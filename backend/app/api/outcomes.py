from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from ..db.database import get_connection
from ..dependencies import require_workspace_id
from ..schemas.exceptions import ExceptionRecord, OutcomeCreateRequest
from ..services.repeat_detector import detect_repeated_systems
from ..services.repository import (
    dict_to_exception_schema,
    get_workspace_exception,
    list_workspace_exceptions,
)

router = APIRouter(prefix="/api/exceptions", tags=["outcomes"])


@router.post("/{exception_id}/outcomes", response_model=ExceptionRecord)
async def record_outcome(
    exception_id: str,
    payload: OutcomeCreateRequest,
    workspace_id: str = Depends(require_workspace_id),
) -> ExceptionRecord:
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    outcome_id = f"out_{uuid.uuid4().hex[:10]}"
    memory_status = "pending" if payload.simulate_memory_failure else "synced"

    with get_connection(workspace_id=workspace_id, readonly=False) as conn:
        existing = get_workspace_exception(conn, workspace_id, exception_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
            )

        caused_int = None if payload.caused_problem is None else (1 if payload.caused_problem else 0)
        conn.execute(
            """
            INSERT INTO outcomes (
                id, workspace_id, exception_id, type, resolution,
                decided_by, notes, caused_problem, memory_status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                outcome_id,
                workspace_id,
                exception_id,
                payload.type,
                payload.resolution,
                payload.decided_by,
                payload.notes,
                caused_int,
                memory_status,
                now_iso,
            ),
        )

        next_status = existing["status"]
        resolved_at = existing["resolved_at"]
        if payload.type in ("resolved", "harmless"):
            next_status = "resolved"
            resolved_at = now_iso
        elif payload.type == "renewed":
            next_status = "active"
            resolved_at = None
        elif payload.type == "incident" and existing["status"] != "resolved":
            next_status = "active"

        next_review_by = payload.new_review_by.strip() if payload.new_review_by else existing["review_by"]
        next_expires_at = payload.new_expires_at.strip() if payload.new_expires_at else (
            payload.new_review_by.strip() if payload.new_review_by else existing["expires_at"]
        )

        conn.execute(
            """
            UPDATE exceptions
            SET status = ?, review_by = ?, expires_at = ?, resolved_at = ?,
                memory_status = ?, updated_at = ?
            WHERE workspace_id = ? AND id = ?
            """,
            (
                next_status,
                next_review_by,
                next_expires_at,
                resolved_at,
                memory_status,
                now_iso,
                workspace_id,
                exception_id,
            ),
        )

        all_rows = list_workspace_exceptions(conn, workspace_id)
        updated = get_workspace_exception(conn, workspace_id, exception_id)

    assert updated is not None
    flags = detect_repeated_systems(all_rows)
    return dict_to_exception_schema(updated, flags.get(updated["system"]))
