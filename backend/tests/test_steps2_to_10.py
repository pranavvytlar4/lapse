from __future__ import annotations

import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.db.database import init_db
from backend.app.main import app
from backend.app.schemas.exceptions import MemoryCitation, StructuredCondition
from backend.app.services.llm import build_renewal_advice
from backend.app.services.version_check import evaluate_dependencies


def _client(tmp_path: Path, monkeypatch) -> tuple[TestClient, Path]:
    db_file = tmp_path / "lapse_full.db"
    monkeypatch.setenv("LAPSE_DB_PATH", str(db_file))
    init_db(db_file)
    return TestClient(app), db_file


def test_step2_sample_loader_idempotent_and_isolated(tmp_path, monkeypatch):
    client, _ = _client(tmp_path, monkeypatch)
    ws_a = {"X-Workspace-Id": "ws_alpha_0001"}
    ws_b = {"X-Workspace-Id": "ws_bravo_0002"}

    res1 = client.post("/api/exceptions/sample", headers=ws_a)
    assert res1.status_code == 200
    assert res1.json()["inserted"] == 40
    assert res1.json()["already_present"] == 0

    # Reload must not duplicate
    res2 = client.post("/api/exceptions/sample", headers=ws_a)
    assert res2.status_code == 200
    assert res2.json()["inserted"] == 0
    assert res2.json()["already_present"] == 40

    list_a = client.get("/api/exceptions", headers=ws_a).json()
    assert len(list_a) == 40
    expiry_states = {e["expiry_state"] for e in list_a}
    assert {"expired", "upcoming", "active", "resolved"}.issubset(expiry_states)

    # Workspace B is isolated
    assert client.get("/api/exceptions", headers=ws_b).json() == []
    assert client.get(f"/api/exceptions/{list_a[0]['id']}", headers=ws_b).status_code == 404


def test_step3_and_step10_recall_and_repeat_detection(tmp_path, monkeypatch):
    client, _ = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_alpha_0003"}
    client.post("/api/exceptions/sample", headers=ws)

    # Step 10: Repeated systems detected
    repeats = client.get("/api/exceptions/repeats", headers=ws).json()
    repeated_systems = {r["system"] for r in repeats}
    assert {"billing-worker", "checkout-api", "auth-gateway"}.issubset(repeated_systems)

    # Step 3: Recall similar records for sample-01 (billing-worker cryptography)
    recall = client.get("/api/exceptions/ws_alpha_0003--sample-01/recall", headers=ws).json()
    assert len(recall["citations"]) >= 1
    assert all(c["verified_in_store"] is True for c in recall["citations"])
    assert any("billing-worker" == c["system"] for c in recall["citations"])


def test_step4_parse_reason_retry_fallback_and_pending_retry(tmp_path, monkeypatch):
    client, _ = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_alpha_0004"}

    # Explicit dependency signal parses on attempt 1
    dep_parse = client.post(
        "/api/exceptions/parse-reason",
        headers=ws,
        json={
            "title": "Skip audit on auth",
            "category": "disabled_security_check",
            "system": "auth-gateway",
            "description": "Bypass pip-audit temporarily",
            "reason": "Waiting to upgrade cryptography >= 43.0.0",
        },
    ).json()
    assert dep_parse["status"] == "parsed"
    assert dep_parse["attempts"] == 1
    assert dep_parse["fallback_used"] is False
    assert dep_parse["condition"]["package_name"] == "cryptography"
    assert dep_parse["condition"]["version_specifier"] == ">=43.0.0"

    # Ambiguous reason retries once then falls back to manual_review
    amb_parse = client.post(
        "/api/exceptions/parse-reason",
        headers=ws,
        json={
            "title": "Temp override",
            "category": "extra_access",
            "system": "custom-svc",
            "description": "Needed temporary access",
            "reason": "Helping partner debug an edge case in staging",
        },
    ).json()
    assert amb_parse["status"] == "manual_fallback"
    assert amb_parse["attempts"] == 2
    assert amb_parse["fallback_used"] is True
    assert amb_parse["condition"]["condition_type"] == "manual_review"

    # Save with simulated memory failure -> pending -> retry-memory -> synced
    created = client.post(
        "/api/exceptions",
        headers=ws,
        json={
            "title": "Temp override",
            "category": "extra_access",
            "description": "Needed temporary access",
            "owner": "dev.one",
            "system": "custom-svc",
            "reason": "Helping partner debug an edge case in staging",
            "end_condition": amb_parse["condition"]["summary"],
            "condition": amb_parse["condition"],
            "severity": "medium",
            "approved_by": "sec-lead",
            "evidence_note": "Ticket notes",
            "expires_at": "2026-12-31",
            "review_by": "2026-12-31",
            "simulate_memory_failure": True,
        },
    )
    assert created.status_code == 201
    exc_id = created.json()["id"]
    assert created.json()["memory_status"] == "pending"

    retried = client.post(f"/api/exceptions/{exc_id}/retry-memory", headers=ws)
    assert retried.status_code == 200
    assert retried.json()["memory_status"] == "synced"


def test_step6_dependency_checker_plain_code(tmp_path, monkeypatch):
    client, _ = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_alpha_0005"}
    client.post("/api/exceptions/sample", headers=ws)

    # Unit checks for MET / NOT MET / CAN'T TELL
    cond = StructuredCondition(
        condition_type="dependency_version",
        summary="Upgrade cryptography >=43.0.0",
        package_name="cryptography",
        version_specifier=">=43.0.0",
        verification_hint="Check requirements.txt",
    )
    assert evaluate_dependencies(cond, "cryptography==43.0.1\n").verdict == "MET"
    assert evaluate_dependencies(cond, "cryptography==41.0.7\n").verdict == "NOT MET"
    assert evaluate_dependencies(cond, "cryptography>=41.0.0\n").verdict == "CAN'T TELL"
    assert evaluate_dependencies(cond, "fastapi==0.115.6\n").verdict == "CAN'T TELL"

    # Batch check endpoint
    batch = client.post(
        "/api/dependencies/check-all",
        headers=ws,
        json={"requirements_txt": "cryptography==43.0.1\nurllib3==2.0.7\npyjwt>=2.6.0\n"},
    )
    assert batch.status_code == 200
    bdata = batch.json()
    assert bdata["checked_count"] >= 3
    assert bdata["met_count"] >= 1
    assert bdata["not_met_count"] >= 1
    assert bdata["cant_tell_count"] >= 1


def test_step5_7_8_9_evidence_and_incident_learning(tmp_path, monkeypatch):
    client, db_file = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_alpha_0006"}

    # Create Exception #1 on 'payments-core' (no history yet)
    cond = {
        "condition_type": "date_deadline",
        "summary": "Unmute latency alert on payments-core",
        "package_name": None,
        "version_specifier": None,
        "target_date": "2027-01-15",
        "reference_ticket": None,
        "verification_hint": "Check p99",
    }
    e1 = client.post(
        "/api/exceptions",
        headers=ws,
        json={
            "title": "Mute p99 latency alert on payments-core",
            "category": "muted_alert",
            "description": "Silenced alert during DB index build",
            "owner": "sre.one",
            "system": "payments-core",
            "reason": "Expected latency spike during index creation",
            "end_condition": "Unmute after index build completes",
            "condition": cond,
            "severity": "high",
            "approved_by": "sre-lead",
            "evidence_note": "",
            "expires_at": "2027-01-15",
            "review_by": "2027-01-15",
        },
    ).json()

    # Create Exception #2 on 'payments-core' before any incident exists
    e2 = client.post(
        "/api/exceptions",
        headers=ws,
        json={
            "title": "Mute 5xx alert on payments-core during rollout",
            "category": "muted_alert",
            "description": "Silenced 5xx alert during deploy",
            "owner": "sre.two",
            "system": "payments-core",
            "reason": "Brief 502s during pod drain",
            "end_condition": "Unmute after deploy finishes",
            "condition": cond,
            "severity": "high",
            "approved_by": "sre-lead",
            "evidence_note": "",
            "expires_at": "2027-01-20",
            "review_by": "2027-01-20",
        },
    ).json()

    before_ev = client.get(f"/api/exceptions/{e2['id']}/evidence", headers=ws).json()
    assert before_ev["with_memory"]["recommendation"] == "renew_with_deadline"

    # Step 7 & 9: Record an INCIDENT outcome on Exception #1
    out_res = client.post(
        f"/api/exceptions/{e1['id']}/outcomes",
        headers=ws,
        json={
            "type": "incident",
            "resolution": "Restored alert after outage",
            "decided_by": "sre.one",
            "notes": "INC-900: Muted alert hid a 40-minute DB deadlock.",
            "caused_problem": True,
        },
    )
    assert out_res.status_code == 200

    # Later advice for Exception #2 now LEARNS from the incident!
    after_ev = client.get(f"/api/exceptions/{e2['id']}/evidence", headers=ws).json()
    assert after_ev["without_memory"]["recommendation"] == "renew_with_deadline"
    assert after_ev["with_memory"]["recommendation"] == "escalate_root_cause"
    assert after_ev["memory_changed_recommendation"] is True
    assert e1["id"] in after_ev["with_memory"]["cited_ids"]

    # Confirm recommendations were stored in SQLite recommendations table
    with sqlite3.connect(db_file) as conn:
        rec_count = conn.execute("SELECT COUNT(*) FROM recommendations").fetchone()[0]
        assert rec_count >= 4


def test_drop_unverified_citations():
    exc = {
        "id": "exc_real",
        "title": "Test",
        "category": "muted_alert",
        "system": "api",
        "severity": "low",
        "status": "active",
        "expiry_state": "active",
        "created_at": "2026-12-01T00:00:00+00:00",
        "review_by": "2027-01-01",
        "expires_at": "2027-01-01",
        "end_condition": "Unmute",
        "outcomes": [],
    }
    fake_citation = MemoryCitation(
        record_id="exc_hallucinated_not_in_db",
        title="Fake",
        system="api",
        category="muted_alert",
        owner="nobody",
        status="resolved",
        caused_problem=True,
        similarity_score=0.9,
        matched_terms=["api"],
        memory_text="Fake",
        outcome_summary="Fake",
        occurred_at="2026-01-01",
        verified_in_store=True,
    )
    advice = build_renewal_advice(
        exc=exc,
        citations=[fake_citation],
        repeat_flag=None,
        memory_on=True,
        verified_record_ids={"exc_real"},
    )
    assert advice.cited_ids == []
    assert advice.citations == []
