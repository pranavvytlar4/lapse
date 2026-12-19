# LAPSE

**Remember every decision. Prevent the next mistake.**

LAPSE is an engineering decision-memory system that remembers why temporary engineering exceptions were created (`disabled_security_check`, `skipped_test`, `muted_alert`, `extra_access`), what happened afterwards, and whether the original reason may no longer apply. It is not a chatbot or a reminder app.

## Tech Stack
- **Frontend**: Next.js, TypeScript, Tailwind CSS (`frontend/{app,components,lib}`)
- **Backend**: Python, FastAPI, Pydantic, SQLite (`backend/app/{api,services,db,schemas}`)
- **Execution Mode**: 100% local Python + SQLite (works automatically with zero external API keys)

## Running Locally

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..
backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --port 8000
```

Run backend tests:
```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

### 2. Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

## Pages
- **Dashboard** (`/`): Load sample data (40 exceptions over 12 months), Hygiene Score (0–100), 12-month exception/incident trend chart, category blast radius, Markdown Audit Export (`.md`), and repeated-system root-cause warnings.
- **Exceptions** (`/exceptions` and `/exceptions/[id]`): Filterable exception registry, Evidence View (Memory OFF vs ON), similarity recall, copyable review summary, outcome recording, and memory retry.
- **Create Exception** (`/exceptions/new`): PR/code bypass scanner (`verify=False`, `# nosec`, `@pytest.mark.skip`, `mute_alert`, `AdministratorAccess`), schema-validated condition structuring with retry + manual fallback, and human confirmation.
- **Renewal Center** (`/renewal`): Expired, Upcoming, and Active tabs with a live Memory ON/OFF toggle and quick human triage actions.
- **Dependency Checker** (`/dependencies`): Upload or paste `requirements.txt` (max 100 KB) for deterministic PEP 440 evaluation (`MET`, `NOT MET`, `CAN'T TELL`).
- **Settings** (`/settings`): Automatic local engine and SQLite memory status + demo workspace reset.

## Documentation
- [SQLite Schema](docs/schema.sql)
- [API & Memory Design Notes](docs/api-and-memory-design.md)
- [2-Minute Product Demo Script](docs/demo-script.md)
