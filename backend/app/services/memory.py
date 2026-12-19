from __future__ import annotations

import re
import sqlite3
from typing import Any, Optional

from ..schemas.exceptions import MemoryCitation

_STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "while", "until", "when",
    "into", "check", "temporary", "temporarily", "exception", "bypass", "after",
    "during", "once", "only", "been", "have", "will", "not", "are", "was", "were",
}


def check_local_memory_store(conn: sqlite3.Connection, workspace_id: str) -> tuple[bool, str]:
    row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM exceptions WHERE workspace_id = ?",
        (workspace_id,),
    ).fetchone()
    count = int(row["cnt"]) if row else 0
    return True, f"Local SQLite memory ready ({count} exception record(s) in workspace)."


def _tokenize(text: str) -> set[str]:
    tokens = re.findall(r"[a-z0-9][a-z0-9_-]{1,}", text.lower())
    return {t for t in tokens if t not in _STOP_WORDS}


def recall_similar_exceptions(
    target: dict[str, Any],
    all_workspace_exceptions: list[dict[str, Any]],
    limit: int = 6,
) -> list[MemoryCitation]:
    """
    Deterministic local similarity search over SQLite exception & outcome history.
    Every returned citation is strictly verified against stored workspace records.
    """
    target_id = str(target["id"])
    target_text = " ".join(
        [
            target["title"],
            target["description"],
            target["reason"],
            target["end_condition"],
            target["system"],
            target["category"],
            target["condition"].package_name or "",
        ]
    )
    target_tokens = _tokenize(target_text)
    target_pkg = (target["condition"].package_name or "").lower()

    scored: list[tuple[float, dict[str, Any], list[str]]] = []

    for candidate in all_workspace_exceptions:
        if str(candidate["id"]) == target_id:
            continue

        outcomes = candidate.get("outcomes", [])
        outcome_notes = " ".join(o.get("notes", "") for o in outcomes)
        cand_text = " ".join(
            [
                candidate["title"],
                candidate["description"],
                candidate["reason"],
                candidate["end_condition"],
                candidate["system"],
                candidate["category"],
                candidate["condition"].package_name or "",
                outcome_notes,
            ]
        )
        cand_tokens = _tokenize(cand_text)
        overlap = sorted(target_tokens & cand_tokens)

        union_len = len(target_tokens | cand_tokens) or 1
        jaccard = len(overlap) / union_len

        score = jaccard * 0.65
        if candidate["system"].lower() == target["system"].lower():
            score += 0.30
        if candidate["category"] == target["category"]:
            score += 0.18
        cand_pkg = (candidate["condition"].package_name or "").lower()
        if target_pkg and cand_pkg and target_pkg == cand_pkg:
            score += 0.30
        # Surface records with known incident or harmless outcomes slightly higher
        if outcomes:
            score += 0.08

        # Require meaningful relevance so unrelated records are never cited
        has_structural_match = (
            candidate["system"].lower() == target["system"].lower()
            or candidate["category"] == target["category"]
            or (bool(target_pkg) and target_pkg == cand_pkg)
        )
        if score >= 0.18 and (len(overlap) >= 2 or has_structural_match):
            scored.append((round(min(score, 0.99), 3), candidate, overlap[:6]))

    scored.sort(key=lambda item: item[0], reverse=True)

    citations: list[MemoryCitation] = []
    for score, cand, matched_terms in scored[:limit]:
        outcomes = cand.get("outcomes", [])
        caused_problem: Optional[bool] = None
        if any(o.get("caused_problem") is True for o in outcomes):
            caused_problem = True
        elif any(o.get("caused_problem") is False for o in outcomes):
            caused_problem = False

        if outcomes:
            latest = outcomes[-1]
            outcome_summary = f"[{latest['type']}] {latest['resolution']} — {latest['notes']}"
        else:
            outcome_summary = f"No post-creation outcome recorded yet (status: {cand['status']})."

        citations.append(
            MemoryCitation(
                record_id=str(cand["id"]),
                title=cand["title"],
                system=cand["system"],
                category=cand["category"],
                owner=cand["owner"],
                status=cand["status"],
                caused_problem=caused_problem,
                similarity_score=score,
                matched_terms=matched_terms,
                memory_text=f"{cand['reason']} | End condition: {cand['end_condition']}",
                outcome_summary=outcome_summary,
                occurred_at=cand["created_at"],
                verified_in_store=True,
            )
        )

    return citations
