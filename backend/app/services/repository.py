from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from ..schemas.exceptions import (
    ExceptionRecord,
    ExpiryState,
    OutcomeRecord,
    RecommendationRecord,
    RepeatFlag,
    StructuredCondition,
)


def compute_expiry_state(
    status: str,
    expires_at: str,
    review_by: str,
    now: datetime | None = None,
) -> ExpiryState:
    """Plain-code date evaluation for Renewal Center (never uses an LLM)."""
    if status == "resolved":
        return "resolved"
    ref_date = (now or datetime.now(timezone.utc)).date()
    target_str = (expires_at or review_by)[:10]
    try:
        due = datetime.strptime(target_str, "%Y-%m-%d").date()
    except ValueError:
        return "expired" if status == "expired" else "active"

    if status == "expired" or due < ref_date:
        return "expired"
    if due <= ref_date + timedelta(days=14):
        return "upcoming"
    return "active"


def _row_to_outcome_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "exception_id": row["exception_id"],
        "type": row["type"],
        "resolution": row["resolution"],
        "decided_by": row["decided_by"],
        "notes": row["notes"],
        "caused_problem": None if row["caused_problem"] is None else bool(row["caused_problem"]),
        "memory_status": row["memory_status"],
        "created_at": row["created_at"],
    }


def _row_to_recommendation_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "exception_id": row["exception_id"],
        "memory_on": bool(row["memory_on"]),
        "recommendation": row["recommendation"],
        "confidence": row["confidence"],
        "text": row["text"],
        "cited_ids": json.loads(row["cited_ids"]),
        "created_at": row["created_at"],
    }


def _row_to_exception_dict(
    row: sqlite3.Row,
    outcomes: list[dict[str, Any]],
    recommendations: list[dict[str, Any]],
) -> dict[str, Any]:
    expiry_state = compute_expiry_state(row["status"], row["expires_at"], row["review_by"])
    effective_status = "expired" if (row["status"] == "active" and expiry_state == "expired") else row["status"]
    return {
        "id": row["id"],
        "workspace_id": row["workspace_id"],
        "sample_key": row["sample_key"],
        "title": row["title"],
        "category": row["category"],
        "description": row["description"],
        "owner": row["owner"],
        "system": row["system"],
        "reason": row["reason"],
        "condition_json": row["condition_json"],
        "condition": StructuredCondition.model_validate_json(row["condition_json"]),
        "end_condition": row["end_condition"],
        "severity": row["severity"],
        "status": effective_status,
        "expiry_state": expiry_state,
        "approved_by": row["approved_by"],
        "evidence_note": row["evidence_note"],
        "memory_status": row["memory_status"],
        "created_at": row["created_at"],
        "expires_at": row["expires_at"],
        "review_by": row["review_by"],
        "resolved_at": row["resolved_at"],
        "updated_at": row["updated_at"],
        "outcomes": outcomes,
        "recommendations": recommendations,
    }


def list_workspace_exceptions(conn: sqlite3.Connection, workspace_id: str) -> list[dict[str, Any]]:
    exc_rows = conn.execute(
        """
        SELECT * FROM exceptions
        WHERE workspace_id = ?
        ORDER BY created_at DESC
        """,
        (workspace_id,),
    ).fetchall()

    outcome_rows = conn.execute(
        """
        SELECT * FROM outcomes
        WHERE workspace_id = ?
        ORDER BY created_at ASC
        """,
        (workspace_id,),
    ).fetchall()

    rec_rows = conn.execute(
        """
        SELECT * FROM recommendations
        WHERE workspace_id = ?
        ORDER BY created_at DESC
        """,
        (workspace_id,),
    ).fetchall()

    outcomes_by_exc: dict[str, list[dict[str, Any]]] = {}
    for orow in outcome_rows:
        outcomes_by_exc.setdefault(orow["exception_id"], []).append(_row_to_outcome_dict(orow))

    recs_by_exc: dict[str, list[dict[str, Any]]] = {}
    for rrow in rec_rows:
        recs_by_exc.setdefault(rrow["exception_id"], []).append(_row_to_recommendation_dict(rrow))

    return [
        _row_to_exception_dict(
            r,
            outcomes_by_exc.get(r["id"], []),
            recs_by_exc.get(r["id"], []),
        )
        for r in exc_rows
    ]


def get_workspace_exception(
    conn: sqlite3.Connection,
    workspace_id: str,
    exception_id: str,
) -> Optional[dict[str, Any]]:
    row = conn.execute(
        """
        SELECT * FROM exceptions
        WHERE workspace_id = ? AND id = ?
        """,
        (workspace_id, exception_id),
    ).fetchone()
    if row is None:
        return None

    outcome_rows = conn.execute(
        """
        SELECT * FROM outcomes
        WHERE workspace_id = ? AND exception_id = ?
        ORDER BY created_at ASC
        """,
        (workspace_id, exception_id),
    ).fetchall()

    rec_rows = conn.execute(
        """
        SELECT * FROM recommendations
        WHERE workspace_id = ? AND exception_id = ?
        ORDER BY created_at DESC
        """,
        (workspace_id, exception_id),
    ).fetchall()

    return _row_to_exception_dict(
        row,
        [_row_to_outcome_dict(o) for o in outcome_rows],
        [_row_to_recommendation_dict(r) for r in rec_rows],
    )


def dict_to_exception_schema(
    exc_dict: dict[str, Any],
    repeat_flag: RepeatFlag | None = None,
) -> ExceptionRecord:
    return ExceptionRecord(
        id=exc_dict["id"],
        workspace_id=exc_dict["workspace_id"],
        sample_key=exc_dict["sample_key"],
        title=exc_dict["title"],
        category=exc_dict["category"],
        description=exc_dict["description"],
        owner=exc_dict["owner"],
        system=exc_dict["system"],
        reason=exc_dict["reason"],
        condition=exc_dict["condition"],
        end_condition=exc_dict["end_condition"],
        severity=exc_dict["severity"],
        status=exc_dict["status"],
        expiry_state=exc_dict["expiry_state"],
        approved_by=exc_dict["approved_by"],
        evidence_note=exc_dict["evidence_note"],
        memory_status=exc_dict["memory_status"],
        created_at=exc_dict["created_at"],
        expires_at=exc_dict["expires_at"],
        review_by=exc_dict["review_by"],
        resolved_at=exc_dict["resolved_at"],
        updated_at=exc_dict["updated_at"],
        outcomes=[OutcomeRecord.model_validate(o) for o in exc_dict["outcomes"]],
        recommendations=[RecommendationRecord.model_validate(r) for r in exc_dict["recommendations"]],
        repeat_flag=repeat_flag,
    )
