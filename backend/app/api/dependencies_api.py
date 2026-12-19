from __future__ import annotations

from fastapi import APIRouter, Depends

from ..db.database import ensure_workspace, get_connection
from ..dependencies import require_workspace_id
from ..schemas.exceptions import BatchDependencyCheckResponse, DependencyCheckRequest
from ..services.repository import list_workspace_exceptions
from ..services.version_check import evaluate_dependencies

router = APIRouter(prefix="/api/dependencies", tags=["dependencies"])


@router.post("/check-all", response_model=BatchDependencyCheckResponse)
async def check_all_dependencies(
    payload: DependencyCheckRequest,
    workspace_id: str = Depends(require_workspace_id),
) -> BatchDependencyCheckResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        rows = list_workspace_exceptions(conn, workspace_id)

    dep_rows = [r for r in rows if r["condition"].condition_type == "dependency_version"]
    results = [
        evaluate_dependencies(
            condition=r["condition"],
            requirements_txt=payload.requirements_txt,
            exception_id=r["id"],
            exception_title=r["title"],
            system=r["system"],
        )
        for r in dep_rows
    ]
    met_count = sum(1 for r in results if r.verdict == "MET")
    not_met_count = sum(1 for r in results if r.verdict == "NOT MET")
    cant_tell_count = sum(1 for r in results if r.verdict == "CAN'T TELL")

    return BatchDependencyCheckResponse(
        checked_count=len(results),
        met_count=met_count,
        not_met_count=not_met_count,
        cant_tell_count=cant_tell_count,
        results=results,
    )
