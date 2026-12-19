from __future__ import annotations

import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.db.database import init_db
from backend.app.main import app


def _client(tmp_path: Path, monkeypatch) -> tuple[TestClient, Path]:
    db_file = tmp_path / "step1_auto.db"
    monkeypatch.setenv("LAPSE_DB_PATH", str(db_file))
    init_db(db_file)
    return TestClient(app), db_file


def test_health_and_schema_tables(tmp_path, monkeypatch):
    client, db_file = _client(tmp_path, monkeypatch)
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}

    with sqlite3.connect(db_file) as conn:
        tables = {
            r[0]
            for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
    assert {"workspaces", "exceptions", "outcomes", "recommendations"}.issubset(tables)


def test_automatic_workspace_status_and_test_endpoint(tmp_path, monkeypatch):
    client, db_file = _client(tmp_path, monkeypatch)

    bad_ws = client.get("/api/settings/status", headers={"X-Workspace-Id": "bad"})
    assert bad_ws.status_code == 400

    headers = {"X-Workspace-Id": "ws_auto_user_001"}
    status_res = client.get("/api/settings/status", headers=headers)
    assert status_res.status_code == 200
    body = status_res.json()
    assert body["ready"] is True
    assert body["local_engine_ok"] is True
    assert body["local_memory_ok"] is True
    assert body["exception_count"] == 0

    test_res = client.post("/api/settings/test", headers=headers)
    assert test_res.status_code == 200
    assert test_res.json()["ready"] is True

    with sqlite3.connect(db_file) as conn:
        ws_rows = conn.execute("SELECT id FROM workspaces").fetchall()
        assert ws_rows == [("ws_auto_user_001",)]
