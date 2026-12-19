from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..db.database import ensure_workspace, get_connection
from ..dependencies import require_workspace_id
from ..schemas.exceptions import (
    AdviceRequest,
    AdviceResult,
    AuditExportResponse,
    DependencyCheckRequest,
    DependencyCheckResponse,
    EvidenceComparisonResponse,
    ExceptionCreateRequest,
    ExceptionRecord,
    ParseReasonRequest,
    ParseReasonResponse,
    RecallResponse,
    RepeatFlag,
    SampleLoadResponse,
    ScanSnippetRequest,
    ScanSnippetResponse,
    WorkspaceAnalyticsResponse,
)
from ..services.analytics import compute_workspace_analytics, render_audit_markdown
from ..services.bypass_scanner import scan_code_for_bypasses
from ..services.llm import build_renewal_advice, parse_reason_with_validation
from ..services.memory import recall_similar_exceptions
from ..services.repeat_detector import detect_repeated_systems
from ..services.repository import (
    dict_to_exception_schema,
    get_workspace_exception,
    list_workspace_exceptions,
)
from ..services.sample_data import build_sample_records
from ..services.version_check import evaluate_dependencies

router = APIRouter(prefix="/api/exceptions", tags=["exceptions"])


def _persist_recommendation(
    workspace_id: str,
    exception_id: str,
    advice: AdviceResult,
) -> None:
    rec_id = f"rec_{uuid.uuid4().hex[:12]}"
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    with get_connection(workspace_id=workspace_id, readonly=False) as conn:
        conn.execute(
            """
            INSERT INTO recommendations (
                id, workspace_id, exception_id, memory_on,
                recommendation, confidence, text, cited_ids, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                rec_id,
                workspace_id,
                exception_id,
                1 if advice.memory_on else 0,
                advice.recommendation,
                advice.confidence,
                advice.text,
                json.dumps(advice.cited_ids),
                now_iso,
            ),
        )


@router.get("", response_model=list[ExceptionRecord])
async def list_exceptions(
    workspace_id: str = Depends(require_workspace_id),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    category: Optional[str] = Query(default=None),
    system: Optional[str] = Query(default=None),
    expiry_state: Optional[str] = Query(default=None),
) -> list[ExceptionRecord]:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        rows = list_workspace_exceptions(conn, workspace_id)

    flags = detect_repeated_systems(rows)
    out: list[ExceptionRecord] = []
    for r in rows:
        if status_filter and r["status"] != status_filter:
            continue
        if category and r["category"] != category:
            continue
        if system and r["system"].lower() != system.lower():
            continue
        if expiry_state and r["expiry_state"] != expiry_state:
            continue
        out.append(dict_to_exception_schema(r, flags.get(r["system"])))
    return out


@router.get("/repeats", response_model=list[RepeatFlag])
async def list_repeat_flags(
    workspace_id: str = Depends(require_workspace_id),
) -> list[RepeatFlag]:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        rows = list_workspace_exceptions(conn, workspace_id)
    flags = detect_repeated_systems(rows)
    repeated = [f for f in flags.values() if f.is_repeated]
    repeated.sort(key=lambda f: (f.incident_count, f.total_exceptions), reverse=True)
    return repeated


@router.get("/analytics", response_model=WorkspaceAnalyticsResponse)
async def get_analytics(
    workspace_id: str = Depends(require_workspace_id),
) -> WorkspaceAnalyticsResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        rows = list_workspace_exceptions(conn, workspace_id)
    return WorkspaceAnalyticsResponse.model_validate(compute_workspace_analytics(rows))


@router.get("/export", response_model=AuditExportResponse)
async def export_audit_report(
    workspace_id: str = Depends(require_workspace_id),
) -> AuditExportResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        ensure_workspace(conn, workspace_id)
        rows = list_workspace_exceptions(conn, workspace_id)
    return AuditExportResponse(
        workspace_id=workspace_id,
        markdown=render_audit_markdown(workspace_id, rows),
    )


@router.post("/scan-snippet", response_model=ScanSnippetResponse)
async def scan_snippet(
    payload: ScanSnippetRequest,
    _: str = Depends(require_workspace_id),
) -> ScanSnippetResponse:
    findings = scan_code_for_bypasses(payload.snippet, payload.default_system.strip())
    return ScanSnippetResponse(
        finding_count=len(findings),
        findings=findings,
    )


@router.post("/sample", response_model=SampleLoadResponse)
async def load_sample_data(
    workspace_id: str = Depends(require_workspace_id),
) -> SampleLoadResponse:
    records = build_sample_records()
    inserted = 0
    already_present = 0

    with get_connection(workspace_id=workspace_id, readonly=False) as conn:
        ensure_workspace(conn, workspace_id)
        for item in records:
            exc_id = f"{workspace_id}--{item['sample_key']}"
            existing = conn.execute(
                "SELECT id FROM exceptions WHERE workspace_id = ? AND sample_key = ?",
                (workspace_id, item["sample_key"]),
            ).fetchone()
            if existing is not None:
                already_present += 1
                continue

            conn.execute(
                """
                INSERT INTO exceptions (
                    id, workspace_id, sample_key, title, category, description,
                    owner, system, reason, condition_json, end_condition,
                    severity, status, approved_by, evidence_note, memory_status,
                    created_at, expires_at, review_by, resolved_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    exc_id,
                    workspace_id,
                    item["sample_key"],
                    item["title"],
                    item["category"],
                    item["description"],
                    item["owner"],
                    item["system"],
                    item["reason"],
                    item["condition_json"],
                    item["end_condition"],
                    item["severity"],
                    item["status"],
                    item["approved_by"],
                    item["evidence_note"],
                    item["memory_status"],
                    item["created_at"],
                    item["expires_at"],
                    item["review_by"],
                    item["resolved_at"],
                    item["updated_at"],
                ),
            )
            for oc in item["outcomes"]:
                oc_id = f"{exc_id}--{oc['suffix']}"
                conn.execute(
                    """
                    INSERT INTO outcomes (
                        id, workspace_id, exception_id, type, resolution,
                        decided_by, notes, caused_problem, memory_status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        oc_id,
                        workspace_id,
                        exc_id,
                        oc["type"],
                        oc["resolution"],
                        oc["decided_by"],
                        oc["notes"],
                        None if oc["caused_problem"] is None else (1 if oc["caused_problem"] else 0),
                        oc["memory_status"],
                        oc["created_at"],
                    ),
                )
            inserted += 1

        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM exceptions WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchone()
        total = int(row["cnt"]) if row else 0

    return SampleLoadResponse(
        inserted=inserted,
        already_present=already_present,
        total_in_workspace=total,
        message=(
            f"Sample load complete: {inserted} inserted, {already_present} already present "
            f"({total} total in workspace)."
        ),
    )


@router.post("/parse-reason", response_model=ParseReasonResponse)
async def parse_reason(
    payload: ParseReasonRequest,
    _: str = Depends(require_workspace_id),
) -> ParseReasonResponse:
    cond, attempts, fallback_used, msg = parse_reason_with_validation(payload)
    return ParseReasonResponse(
        status="manual_fallback" if fallback_used else "parsed",
        condition=cond,
        attempts=attempts,
        fallback_used=fallback_used,
        message=msg,
    )


@router.post("", response_model=ExceptionRecord, status_code=status.HTTP_201_CREATED)
async def create_exception(
    payload: ExceptionCreateRequest,
    workspace_id: str = Depends(require_workspace_id),
) -> ExceptionRecord:
    exc_id = f"exc_{uuid.uuid4().hex[:10]}"
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    cond_json = json.dumps(payload.condition.model_dump())
    memory_status = "pending" if payload.simulate_memory_failure else "synced"

    with get_connection(workspace_id=workspace_id, readonly=False) as conn:
        ensure_workspace(conn, workspace_id)
        conn.execute(
            """
            INSERT INTO exceptions (
                id, workspace_id, sample_key, title, category, description,
                owner, system, reason, condition_json, end_condition,
                severity, status, approved_by, evidence_note, memory_status,
                created_at, expires_at, review_by, resolved_at, updated_at
            ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, NULL, ?)
            """,
            (
                exc_id,
                workspace_id,
                payload.title,
                payload.category,
                payload.description,
                payload.owner,
                payload.system,
                payload.reason,
                cond_json,
                payload.end_condition,
                payload.severity,
                payload.approved_by,
                payload.evidence_note,
                memory_status,
                now_iso,
                payload.expires_at,
                payload.review_by,
                now_iso,
            ),
        )
        all_rows = list_workspace_exceptions(conn, workspace_id)
        created = get_workspace_exception(conn, workspace_id, exc_id)

    assert created is not None
    flags = detect_repeated_systems(all_rows)
    return dict_to_exception_schema(created, flags.get(created["system"]))


@router.get("/{exception_id}", response_model=ExceptionRecord)
async def get_exception(
    exception_id: str,
    workspace_id: str = Depends(require_workspace_id),
) -> ExceptionRecord:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        all_rows = list_workspace_exceptions(conn, workspace_id)
        row = get_workspace_exception(conn, workspace_id, exception_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
        )
    flags = detect_repeated_systems(all_rows)
    return dict_to_exception_schema(row, flags.get(row["system"]))


@router.post("/{exception_id}/retry-memory", response_model=ExceptionRecord)
async def retry_memory_sync(
    exception_id: str,
    workspace_id: str = Depends(require_workspace_id),
) -> ExceptionRecord:
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    with get_connection(workspace_id=workspace_id, readonly=False) as conn:
        row = get_workspace_exception(conn, workspace_id, exception_id)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
            )
        conn.execute(
            "UPDATE exceptions SET memory_status = 'synced', updated_at = ? WHERE workspace_id = ? AND id = ?",
            (now_iso, workspace_id, exception_id),
        )
        conn.execute(
            "UPDATE outcomes SET memory_status = 'synced' WHERE workspace_id = ? AND exception_id = ?",
            (workspace_id, exception_id),
        )
        all_rows = list_workspace_exceptions(conn, workspace_id)
        updated = get_workspace_exception(conn, workspace_id, exception_id)

    assert updated is not None
    flags = detect_repeated_systems(all_rows)
    return dict_to_exception_schema(updated, flags.get(updated["system"]))


@router.get("/{exception_id}/recall", response_model=RecallResponse)
async def recall_for_exception(
    exception_id: str,
    workspace_id: str = Depends(require_workspace_id),
) -> RecallResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        all_rows = list_workspace_exceptions(conn, workspace_id)
        target = get_workspace_exception(conn, workspace_id, exception_id)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
        )

    citations = recall_similar_exceptions(target, all_rows)
    msg = (
        f"Recalled {len(citations)} stored exception record(s) from SQLite memory."
        if citations
        else "No similar past records exist in this workspace."
    )
    return RecallResponse(exception_id=exception_id, citations=citations, message=msg)


@router.post("/{exception_id}/advice", response_model=AdviceResult)
async def generate_advice(
    exception_id: str,
    payload: AdviceRequest,
    workspace_id: str = Depends(require_workspace_id),
) -> AdviceResult:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        all_rows = list_workspace_exceptions(conn, workspace_id)
        target = get_workspace_exception(conn, workspace_id, exception_id)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
        )

    flags = detect_repeated_systems(all_rows)
    verified_ids = {str(r["id"]) for r in all_rows}
    citations = recall_similar_exceptions(target, all_rows) if payload.memory_on else []
    advice = build_renewal_advice(
        exc=target,
        citations=citations,
        repeat_flag=flags.get(target["system"]),
        memory_on=payload.memory_on,
        verified_record_ids=verified_ids,
    )
    _persist_recommendation(workspace_id, exception_id, advice)
    return advice


@router.get("/{exception_id}/evidence", response_model=EvidenceComparisonResponse)
async def compare_evidence(
    exception_id: str,
    workspace_id: str = Depends(require_workspace_id),
) -> EvidenceComparisonResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        all_rows = list_workspace_exceptions(conn, workspace_id)
        target = get_workspace_exception(conn, workspace_id, exception_id)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
        )

    flags = detect_repeated_systems(all_rows)
    verified_ids = {str(r["id"]) for r in all_rows}
    citations = recall_similar_exceptions(target, all_rows)

    without_mem = build_renewal_advice(
        exc=target,
        citations=[],
        repeat_flag=None,
        memory_on=False,
        verified_record_ids=verified_ids,
    )
    with_mem = build_renewal_advice(
        exc=target,
        citations=citations,
        repeat_flag=flags.get(target["system"]),
        memory_on=True,
        verified_record_ids=verified_ids,
    )
    if not os.environ.get("VERCEL"):
        _persist_recommendation(workspace_id, exception_id, without_mem)
        _persist_recommendation(workspace_id, exception_id, with_mem)

    changed = (
        without_mem.recommendation != with_mem.recommendation
        or without_mem.confidence != with_mem.confidence
    )
    if not with_mem.cited_ids:
        summary = "No matching past records exist in this workspace, so memory added no new citations."
    elif changed:
        summary = (
            f"Memory shifted recommendation from '{without_mem.recommendation}' ({without_mem.confidence}) "
            f"to '{with_mem.recommendation}' ({with_mem.confidence}) using {len(with_mem.cited_ids)} cited record(s)."
        )
    else:
        summary = (
            f"Memory reinforced '{with_mem.recommendation}' with {len(with_mem.cited_ids)} cited record(s)."
        )

    return EvidenceComparisonResponse(
        exception_id=exception_id,
        without_memory=without_mem,
        with_memory=with_mem,
        memory_changed_recommendation=changed,
        change_summary=summary,
    )


@router.post("/{exception_id}/check-dependencies", response_model=DependencyCheckResponse)
async def check_single_dependency(
    exception_id: str,
    payload: DependencyCheckRequest,
    workspace_id: str = Depends(require_workspace_id),
) -> DependencyCheckResponse:
    with get_connection(workspace_id=workspace_id, readonly=True) as conn:
        target = get_workspace_exception(conn, workspace_id, exception_id)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Exception not found in this workspace."},
        )
    return evaluate_dependencies(
        condition=target["condition"],
        requirements_txt=payload.requirements_txt,
        exception_id=target["id"],
        exception_title=target["title"],
        system=target["system"],
    )
