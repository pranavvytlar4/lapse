from __future__ import annotations

import hashlib
import os
import secrets
import sqlite3
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator, Optional

from ..config import DEFAULT_DB_PATH


_INITIALIZED_PATHS: set[str] = set()


def get_db_path(workspace_id: Optional[str] = None) -> Path:
    override = os.environ.get("LAPSE_DB_PATH")
    if override:
        return Path(override)
    if os.environ.get("VERCEL"):
        if workspace_id:
            return Path(f"/tmp/lapse_ws_{workspace_id}.db")
        return Path("/tmp/lapse.db")
    return DEFAULT_DB_PATH


def _blob_sync_enabled(db_path: Path | None, workspace_id: Optional[str]) -> bool:
    return bool(
        db_path is None
        and workspace_id
        and os.environ.get("LAPSE_DB_PATH") is None
        and os.environ.get("VERCEL")
        and (os.environ.get("BLOB_READ_WRITE_TOKEN") or os.environ.get("VERCEL_OIDC_TOKEN"))
    )


def _blob_prefix(workspace_id: str) -> str:
    return f"lapse-workspaces/{workspace_id}/"


def _pull_workspace_db_from_blob(workspace_id: str, target: Path) -> None:
    from vercel.blob import BlobNotFoundError, sync as vb

    items = list(vb.query_blobs(prefix=_blob_prefix(workspace_id)))
    if not items:
        if target.exists():
            target.unlink()
        etag_file = target.with_suffix(".etag")
        if etag_file.exists():
            etag_file.unlink()
        _INITIALIZED_PATHS.discard(str(target))
        return

    latest = max(items, key=lambda item: (item.pathname, item.uploaded_at))
    etag_file = target.with_suffix(".etag")
    if target.exists() and etag_file.exists():
        if etag_file.read_text(encoding="utf-8").strip() == latest.etag:
            return

    try:
        res = vb.get_blob(latest.url, access="private")
    except BlobNotFoundError:
        return

    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_suffix(".db.dl")
    tmp_path.write_bytes(res.body)
    tmp_path.replace(target)
    etag_file.write_text(latest.etag, encoding="utf-8")
    _INITIALIZED_PATHS.discard(str(target))


def _push_workspace_db_to_blob(workspace_id: str, target: Path) -> None:
    from vercel.blob import BlobError, sync as vb

    prefix = _blob_prefix(workspace_id)
    existing_urls = [item.url for item in vb.query_blobs(prefix=prefix)]
    pathname = f"{prefix}{int(time.time() * 1000):016d}-{uuid.uuid4().hex[:8]}.sqlite"
    uploaded = vb.put_blob(
        pathname,
        target.read_bytes(),
        access="private",
        content_type="application/x-sqlite3",
        add_random_suffix=False,
        allow_overwrite=False,
        cache_control_max_age=0,
    )
    target.with_suffix(".etag").write_text(uploaded.etag, encoding="utf-8")
    stale_urls = [u for u in existing_urls if u != uploaded.url]
    if stale_urls:
        try:
            vb.delete_blob(stale_urls)
        except BlobError:
            pass


def hash_api_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def init_db(db_path: Path | None = None) -> None:
    target = db_path or get_db_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(target) as conn:
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                label TEXT NOT NULL DEFAULT 'Default Workspace',
                created_at TEXT NOT NULL
            );
            """
        )
        ws_cols = {r[1] for r in conn.execute("PRAGMA table_info(workspaces)").fetchall()}
        if "label" not in ws_cols:
            conn.execute(
                "ALTER TABLE workspaces ADD COLUMN label TEXT NOT NULL DEFAULT 'Default Workspace';"
            )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS api_keys (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                label TEXT NOT NULL,
                key_prefix TEXT NOT NULL,
                key_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                revoked_at TEXT,
                FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_api_keys_workspace
            ON api_keys (workspace_id, created_at DESC);
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS exceptions (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                sample_key TEXT,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                description TEXT NOT NULL,
                owner TEXT NOT NULL,
                system TEXT NOT NULL,
                reason TEXT NOT NULL,
                condition_json TEXT NOT NULL,
                end_condition TEXT NOT NULL,
                severity TEXT NOT NULL,
                status TEXT NOT NULL,
                approved_by TEXT NOT NULL,
                evidence_note TEXT NOT NULL DEFAULT '',
                memory_status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                review_by TEXT NOT NULL,
                resolved_at TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS idx_exceptions_workspace_sample
            ON exceptions (workspace_id, sample_key)
            WHERE sample_key IS NOT NULL;
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_exceptions_workspace_created
            ON exceptions (workspace_id, created_at DESC);
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS outcomes (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                exception_id TEXT NOT NULL,
                type TEXT NOT NULL,
                resolution TEXT NOT NULL,
                decided_by TEXT NOT NULL,
                notes TEXT NOT NULL,
                caused_problem INTEGER,
                memory_status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL,
                FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
                FOREIGN KEY (exception_id) REFERENCES exceptions(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_outcomes_workspace_exc
            ON outcomes (workspace_id, exception_id, created_at DESC);
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS recommendations (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                exception_id TEXT NOT NULL,
                memory_on INTEGER NOT NULL,
                recommendation TEXT NOT NULL,
                confidence TEXT NOT NULL,
                text TEXT NOT NULL,
                cited_ids TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
                FOREIGN KEY (exception_id) REFERENCES exceptions(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_recommendations_workspace_exc
            ON recommendations (workspace_id, exception_id, created_at DESC);
            """
        )
        conn.commit()
    _INITIALIZED_PATHS.add(str(target))


def ensure_workspace(conn: sqlite3.Connection, workspace_id: str) -> None:
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    conn.execute(
        """
        INSERT OR IGNORE INTO workspaces (id, label, created_at)
        VALUES (?, 'Local Workspace', ?)
        """,
        (workspace_id, now_iso),
    )


def create_workspace_api_key(
    conn: sqlite3.Connection,
    workspace_id: str,
    label: str = "Local key",
) -> dict[str, str]:
    """Generate a new random LAPSE API key, store only its SHA-256 hash, and return the raw key once."""
    ensure_workspace(conn, workspace_id)
    raw_key = f"lapse_sk_{secrets.token_hex(16)}"
    key_id = f"key_{secrets.token_hex(8)}"
    key_prefix = raw_key[:16]
    key_hash = hash_api_key(raw_key)
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    conn.execute(
        """
        INSERT INTO api_keys (id, workspace_id, label, key_prefix, key_hash, created_at, revoked_at)
        VALUES (?, ?, ?, ?, ?, ?, NULL)
        """,
        (key_id, workspace_id, label, key_prefix, key_hash, now_iso),
    )
    return {
        "id": key_id,
        "workspace_id": workspace_id,
        "label": label,
        "key_prefix": key_prefix,
        "api_key": raw_key,
        "created_at": now_iso,
    }


def verify_workspace_api_key(
    conn: sqlite3.Connection,
    workspace_id: str,
    raw_key: str,
) -> Optional[sqlite3.Row]:
    key_hash = hash_api_key(raw_key)
    return conn.execute(
        """
        SELECT id, label, key_prefix, created_at
        FROM api_keys
        WHERE workspace_id = ? AND key_hash = ? AND revoked_at IS NULL
        """,
        (workspace_id, key_hash),
    ).fetchone()


def list_workspace_api_keys(conn: sqlite3.Connection, workspace_id: str) -> list[dict[str, str | None]]:
    rows = conn.execute(
        """
        SELECT id, label, key_prefix, created_at, revoked_at
        FROM api_keys
        WHERE workspace_id = ?
        ORDER BY created_at DESC
        """,
        (workspace_id,),
    ).fetchall()
    return [
        {
            "id": r["id"],
            "label": r["label"],
            "key_prefix": r["key_prefix"],
            "created_at": r["created_at"],
            "revoked_at": r["revoked_at"],
        }
        for r in rows
    ]


def revoke_workspace_api_key(conn: sqlite3.Connection, workspace_id: str, key_id: str) -> bool:
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    cur = conn.execute(
        """
        UPDATE api_keys
        SET revoked_at = ?
        WHERE workspace_id = ? AND id = ? AND revoked_at IS NULL
        """,
        (now_iso, workspace_id, key_id),
    )
    return cur.rowcount > 0


@contextmanager
def get_connection(
    db_path: Path | None = None,
    *,
    workspace_id: Optional[str] = None,
    readonly: bool = False,
) -> Iterator[sqlite3.Connection]:
    use_blob = _blob_sync_enabled(db_path, workspace_id)
    target = db_path or get_db_path(workspace_id=workspace_id)
    if use_blob and workspace_id:
        _pull_workspace_db_from_blob(workspace_id, target)
    if str(target) not in _INITIALIZED_PATHS or not target.exists():
        init_db(target)
    conn = sqlite3.connect(target)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=DELETE;")
    conn.execute("PRAGMA foreign_keys = ON;")
    committed = False
    try:
        yield conn
        conn.commit()
        committed = True
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
    if use_blob and workspace_id and committed and not readonly and target.exists():
        _push_workspace_db_to_blob(workspace_id, target)
