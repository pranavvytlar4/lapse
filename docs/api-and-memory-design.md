# LAPSE — API & Memory Design Notes

## Architecture Overview
- **Frontend (`frontend/{app,components,lib}`)**: Next.js App Router with 6 pages (`Dashboard`, `Exceptions`, `Create Exception`, `Renewal Center`, `Dependency Checker`, `Settings`).
- **Backend (`backend/app/{api,services,db,schemas}`)**: FastAPI + Pydantic v2 + SQLite.
- **Zero-External-API Local Mode**: All workspace initialization, reason structuring, similarity memory recall, date/expiry checks, PEP 440 dependency checks, and repeat-system detection execute locally in Python + SQLite with no external API keys required.

## Workspace Isolation
- The browser generates a random `workspace_id` (`ws_...`) in `localStorage` and sends it on every API request via `X-Workspace-Id`.
- All SQLite tables (`exceptions`, `outcomes`, `recommendations`) filter strictly on `workspace_id`. Workspace ID separates demo data and is not authentication.

## Local Memory & Evidence Grounding
1. **Source of Truth**: `exceptions` and `outcomes` in SQLite store every temporary bypass, its structured end condition (`condition_json`), and post-creation decisions (`incident`, `resolved`, `harmless`, `renewed`).
2. **Deterministic Similarity Recall (`backend/app/services/memory.py`)**:
   - Tokenizes `title`, `description`, `reason`, `end_condition`, `system`, `category`, `package_name`, and recorded `outcomes.notes`.
   - Scores candidate historical records using Jaccard token overlap plus structural boosts for matching `system`, `category`, and `package_name`, and surfaces records with verified outcomes.
3. **Strict Citation Verification (`backend/app/services/llm.py`)**:
   - Every claim about the past must cite a `record_id` verified against the workspace's SQLite rows. Any unverified ID is dropped automatically.
   - Advice separates **Facts** (exact dates, severity, stored outcomes) from **Predictions** (risk forecast based on cited incidents or harmless closures).
   - If no matching past records exist, LAPSE explicitly says so.
4. **Pending Memory & Retry**:
   - Records carry `memory_status` (`synced` or `pending`). If memory indexing is marked `pending`, `POST /api/exceptions/{id}/retry-memory` syncs it cleanly.

## Plain-Code Rule Engines
- **Expiry & Renewal State (`repository.py`)**: Date comparisons (`expired`, `upcoming` within 14 days, `active`, `resolved`) run in plain Python.
- **Dependency Checker (`version_check.py`)**: Parses `requirements.txt` (max 100 KB) using `packaging.requirements` + `packaging.specifiers` and returns `MET`, `NOT MET`, or `CAN'T TELL`.
- **Repeat Detection (`repeat_detector.py`)**: Flags any `system` with `>= 3` exceptions (or `>= 2` with an incident) and recommends resolving the systemic root cause.

## REST API Surface
| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Health check |
| `GET /api/settings/status`, `POST /api/settings/test` | Automatic workspace & local engine readiness |
| `GET /api/exceptions` | List workspace exceptions with repeat flags & expiry state |
| `GET /api/exceptions/repeats` | Systems flagged for repeated exceptions |
| `POST /api/exceptions/sample` | Idempotent 40-item 12-month sample loader |
| `POST /api/exceptions/parse-reason` | Schema-validated reason structuring (retry + manual fallback) |
| `POST /api/exceptions` | Save human-confirmed exception |
| `GET /api/exceptions/{id}` | Full exception detail, outcomes, recommendations, repeat flag |
| `POST /api/exceptions/{id}/retry-memory` | Retry pending memory sync |
| `GET /api/exceptions/{id}/recall` | Recall similar stored exceptions |
| `POST /api/exceptions/{id}/advice` | Evaluate Memory ON or OFF advice (persisted in `recommendations`) |
| `GET /api/exceptions/{id}/evidence` | Side-by-side Memory OFF vs Memory ON evidence comparison |
| `POST /api/exceptions/{id}/check-dependencies` | Check `requirements.txt` against one exception |
| `POST /api/dependencies/check-all` | Check `requirements.txt` against all dependency exceptions |
| `POST /api/exceptions/{id}/outcomes` | Record human decision / incident outcome |
