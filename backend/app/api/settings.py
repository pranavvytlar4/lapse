from __future__ import annotations

from fastapi import APIRouter, Depends

from ..db.database import ensure_workspace, get_connection
from ..dependencies import require_workspace_id
from ..schemas.settings import SettingsTestResponse
from ..services.llm import check_local_reason_engine
from ..services.memory import check_local_memory_store

router = APIRouter(prefix="/api/settings", tags=["settings"])


def _build_status(workspace_id: str) -> SettingsTestResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        engine_ok, engine_msg = check_local_reason_engine()
        mem_ok, mem_msg = check_local_memory_store(conn, workspace_id)
        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM exceptions WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchone()
        count = int(row["cnt"]) if row else 0

    return SettingsTestResponse(
        workspace_id=workspace_id,
        ready=engine_ok and mem_ok,
        local_engine_ok=engine_ok,
        local_engine_message=engine_msg,
        local_memory_ok=mem_ok,
        local_memory_message=mem_msg,
        exception_count=count,
    )


@router.get("/status", response_model=SettingsTestResponse)
async def get_settings_status(
    workspace_id: str = Depends(require_workspace_id),
) -> SettingsTestResponse:
    return _build_status(workspace_id)


@router.post("/test", response_model=SettingsTestResponse)
async def test_settings(
    workspace_id: str = Depends(require_workspace_id),
) -> SettingsTestResponse:
    return _build_status(workspace_id)
