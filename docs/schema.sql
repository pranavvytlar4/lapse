PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL DEFAULT 'Default Workspace',
    created_at TEXT NOT NULL
);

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

CREATE UNIQUE INDEX IF NOT EXISTS idx_exceptions_workspace_sample
ON exceptions (workspace_id, sample_key)
WHERE sample_key IS NOT NULL;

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
