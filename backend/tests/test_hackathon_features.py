from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.db.database import init_db
from backend.app.main import app


def _client(tmp_path: Path, monkeypatch) -> TestClient:
    db_file = tmp_path / "hackathon_features.db"
    monkeypatch.setenv("LAPSE_DB_PATH", str(db_file))
    init_db(db_file)
    return TestClient(app)


def test_analytics_and_audit_export(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_hack_analytics_01"}
    client.post("/api/exceptions/sample", headers=ws)

    analytics = client.get("/api/exceptions/analytics", headers=ws)
    assert analytics.status_code == 200
    data = analytics.json()
    assert 0 <= data["hygiene_score"] <= 100
    assert data["total"] == 40
    assert data["repeated_system_count"] >= 3
    assert len(data["monthly_trend"]) >= 6
    assert "disabled_security_check" in data["by_category"]

    export = client.get("/api/exceptions/export", headers=ws)
    assert export.status_code == 200
    md = export.json()["markdown"]
    assert "# LAPSE Engineering Exception Audit Report" in md
    assert "billing-worker" in md
    assert "Historical Incidents" in md


def test_scan_snippet_detects_bypasses(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    ws = {"X-Workspace-Id": "ws_hack_scanner_02"}

    snippet = """
    requests.get(url, verify=False)  # SEC-412 temporary staging cert
    @pytest.mark.skip(reason="flaky SMTP mock")
    def test_webhook_retry(): pass
    # nosec B105 cryptography>=43.0.0
    """
    res = client.post(
        "/api/exceptions/scan-snippet",
        headers=ws,
        json={"snippet": snippet, "default_system": "webhook-dispatcher"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["finding_count"] == 3
    categories = {f["category"] for f in body["findings"]}
    assert "disabled_security_check" in categories
    assert "skipped_test" in categories
    assert any(f["condition"]["reference_ticket"] == "SEC-412" for f in body["findings"])
    assert any(f["condition"]["package_name"] == "cryptography" for f in body["findings"])
