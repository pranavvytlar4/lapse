from __future__ import annotations

import json
import re
from typing import Any, Optional

from pydantic import ValidationError

from ..config import ENGINE_MODE
from ..schemas.exceptions import (
    AdviceResult,
    MemoryCitation,
    ParseReasonRequest,
    RepeatFlag,
    StructuredCondition,
)


def check_local_reason_engine() -> tuple[bool, str]:
    return True, f"Local Python reasoning engine ready ({ENGINE_MODE}, zero external APIs)."


_DEP_PATTERN = re.compile(
    r"\b([a-zA-Z][a-zA-Z0-9._-]{1,40})\s*(>=|<=|==|!=|~=|>|<)\s*([0-9]+(?:\.[0-9]+){1,3})\b"
)
_PKG_UPGRADE_PATTERN = re.compile(
    r"\b(?:upgrade|bump|update|pin)\s+([a-zA-Z][a-zA-Z0-9._-]{1,40})\s+(?:to\s+)?(?:v)?([0-9]+(?:\.[0-9]+){1,3})\b",
    re.IGNORECASE,
)
_TICKET_PATTERN = re.compile(r"\b([A-Z]{2,8}-[0-9]{1,6})\b")
_ISO_DATE_PATTERN = re.compile(r"\b(20[2-3][0-9]-[01][0-9]-[0-3][0-9])\b")
_METRIC_PATTERN = re.compile(
    r"\b(p99|p95|latency|error rate|cpu|ram|memory|queue|disk)\b.{0,24}(<=|>=|<|>|below|under)\s*[0-9]+%?(?:ms|s)?",
    re.IGNORECASE,
)


def _extract_candidate_dict(req: ParseReasonRequest, relaxed: bool = False) -> dict[str, Any]:
    combined = " ".join(
        p for p in [req.end_condition_hint or "", req.reason, req.description, req.title] if p
    )

    dep_match = _DEP_PATTERN.search(combined)
    if dep_match:
        pkg = dep_match.group(1).lower()
        spec = f"{dep_match.group(2)}{dep_match.group(3)}"
        return {
            "condition_type": "dependency_version",
            "summary": req.end_condition_hint or f"Upgrade {pkg} to {spec} in requirements.txt",
            "package_name": pkg,
            "version_specifier": spec,
            "target_date": None,
            "reference_ticket": None,
            "verification_hint": f"Run Dependency Checker on requirements.txt for {pkg}{spec}",
        }

    pkg_up = _PKG_UPGRADE_PATTERN.search(combined)
    if pkg_up:
        pkg = pkg_up.group(1).lower()
        spec = f">={pkg_up.group(2)}"
        return {
            "condition_type": "dependency_version",
            "summary": req.end_condition_hint or f"Upgrade {pkg} to {spec} in requirements.txt",
            "package_name": pkg,
            "version_specifier": spec,
            "target_date": None,
            "reference_ticket": None,
            "verification_hint": f"Run Dependency Checker on requirements.txt for {pkg}{spec}",
        }

    ticket_match = _TICKET_PATTERN.search(combined)
    if ticket_match:
        ticket = ticket_match.group(1)
        return {
            "condition_type": "ticket_or_milestone",
            "summary": req.end_condition_hint or f"Resolve once ticket {ticket} is closed on {req.system}",
            "package_name": None,
            "version_specifier": None,
            "target_date": None,
            "reference_ticket": ticket,
            "verification_hint": f"Verify ticket {ticket} is marked Done and restore safeguard on {req.system}",
        }

    date_match = _ISO_DATE_PATTERN.search(combined)
    if date_match:
        dt = date_match.group(1)
        return {
            "condition_type": "date_deadline",
            "summary": req.end_condition_hint or f"Review and restore safeguard on {req.system} by {dt}",
            "package_name": None,
            "version_specifier": None,
            "target_date": dt,
            "reference_ticket": None,
            "verification_hint": f"Confirm bypass is no longer needed on {req.system} after {dt}",
        }

    metric_match = _METRIC_PATTERN.search(combined)
    if metric_match:
        phrase = metric_match.group(0).strip()
        return {
            "condition_type": "metric_threshold",
            "summary": req.end_condition_hint or f"Restore safeguard once {phrase} stabilizes on {req.system}",
            "package_name": None,
            "version_specifier": None,
            "target_date": None,
            "reference_ticket": None,
            "verification_hint": f"Check observability metrics ({phrase}) for {req.system}",
        }

    if relaxed:
        summary = (req.end_condition_hint or req.reason.strip())[:280]
        if len(summary) < 3:
            summary = f"Review {req.title} on {req.system}"
        return {
            "condition_type": "manual_review",
            "summary": summary,
            "package_name": None,
            "version_specifier": None,
            "target_date": None,
            "reference_ticket": None,
            "verification_hint": f"Confirm with {req.system} owner before restoring safeguard",
        }

    # First pass returns an incomplete draft if no explicit signal found so retry triggers
    return {"condition_type": "manual_review", "summary": ""}


def parse_reason_with_validation(req: ParseReasonRequest) -> tuple[StructuredCondition, int, bool, str]:
    """
    Structure a written exception reason into StructuredCondition JSON:
    validate against Pydantic schema, retry once with relaxed normalization, then fall back to manual form.
    """
    for attempt in (1, 2):
        candidate = _extract_candidate_dict(req, relaxed=(attempt == 2))
        try:
            raw_json = json.dumps(candidate)
            validated = StructuredCondition.model_validate_json(raw_json)
            if attempt == 1:
                return (
                    validated,
                    1,
                    False,
                    "Structured condition extracted and schema-validated. Review and confirm below.",
                )
            return (
                validated,
                2,
                True,
                "No explicit package/ticket/date token detected; using manual-review template after 1 retry. Please edit before saving.",
            )
        except ValidationError:
            continue

    fallback = StructuredCondition(
        condition_type="manual_review",
        summary=(req.end_condition_hint or req.title)[:280],
        verification_hint=f"Manually verify end condition for {req.system}",
    )
    return fallback, 2, True, "Fallback to manual condition form after validation retry."


def build_renewal_advice(
    exc: dict[str, Any],
    citations: list[MemoryCitation],
    repeat_flag: Optional[RepeatFlag],
    memory_on: bool,
    verified_record_ids: set[str],
) -> AdviceResult:
    """
    Generate deterministic renewal advice with Memory ON or OFF.
    Strictly separates Facts from Predictions and drops any unverified citation IDs.
    """
    facts: list[str] = [
        f"Record {exc['id']} on '{exc['system']}' ({exc['category']}) has severity '{exc['severity']}' and status '{exc['status']}' (expiry state: {exc['expiry_state']}).",
        f"Created {exc['created_at'][:10]}; review due {exc['review_by']}; expires {exc['expires_at']}.",
        f"Confirmed end condition: {exc['end_condition']}.",
    ]
    if exc.get("outcomes"):
        latest = exc["outcomes"][-1]
        facts.append(
            f"Latest recorded outcome on this exception: [{latest['type']}] by {latest['decided_by']} on {latest['created_at'][:10]} ({latest['notes']})."
        )

    if not memory_on:
        predictions: list[str] = []
        if exc["expiry_state"] == "expired":
            recommendation = "restore_safeguard"
            confidence = "medium"
            headline = "End date has passed; verify if safeguard can be restored."
            predictions.append(
                "Based solely on the passed expiry date (without historical memory), keeping an expired bypass open increases drift risk."
            )
        elif exc["severity"] in ("high", "critical") or exc["expiry_state"] == "upcoming":
            recommendation = "renew_with_deadline"
            confidence = "low"
            headline = "Review upcoming deadline with the owner before any renewal."
            predictions.append(
                "Without historical memory, LAPSE cannot estimate whether similar bypasses previously caused incidents or proved harmless."
            )
        else:
            recommendation = "renew_with_deadline"
            confidence = "low"
            headline = "Active exception within window; verify end condition manually."
            predictions.append(
                "Memory is OFF, so no past outcomes on this system were consulted."
            )

        text = (
            f"{headline} Facts: {exc['title']} ({exc['expiry_state']}, severity {exc['severity']}). "
            "No past records were consulted because Memory is OFF."
        )
        return AdviceResult(
            memory_on=False,
            recommendation=recommendation,  # type: ignore[arg-type]
            confidence=confidence,  # type: ignore[arg-type]
            headline=headline,
            facts=facts,
            predictions=predictions,
            text=text,
            cited_ids=[],
            citations=[],
            repeat_flag=None,
            notice="Memory OFF: evaluated using only this record's current fields.",
        )

    # Memory ON: strictly drop any citation whose record_id is not verified in SQLite
    verified_citations = [c for c in citations if c.record_id in verified_record_ids]
    cited_ids = [c.record_id for c in verified_citations]

    incident_citations = [c for c in verified_citations if c.caused_problem is True]
    harmless_citations = [c for c in verified_citations if c.caused_problem is False]

    if verified_citations:
        facts.append(
            f"Recalled {len(verified_citations)} stored record(s): "
            + ", ".join(c.record_id for c in verified_citations)
            + f" ({len(incident_citations)} caused problem(s), {len(harmless_citations)} harmless)."
        )
        for c in verified_citations[:3]:
            facts.append(f"Cited [{c.record_id}] ({c.title}): {c.outcome_summary}")
    else:
        facts.append("No similar past records exist in this workspace's SQLite memory.")

    if repeat_flag and repeat_flag.is_repeated:
        facts.append(
            f"System '{repeat_flag.system}' has {repeat_flag.total_exceptions} total exceptions "
            f"({repeat_flag.incident_count} incident(s))."
        )

    predictions = []
    if repeat_flag and repeat_flag.is_repeated and (incident_citations or repeat_flag.incident_count > 0):
        recommendation = "escalate_root_cause"
        confidence = "high"
        headline = f"Repeated exceptions on '{exc['system']}' with prior incidents — address root cause and restore safeguard."
        predictions.append(
            f"Prediction: Approving another temporary bypass on '{exc['system']}' carries high recurrence and incident risk based on {', '.join(cited_ids) or repeat_flag.system}."
        )
    elif incident_citations:
        recommendation = "restore_safeguard"
        confidence = "high"
        headline = f"Restore safeguard — {len(incident_citations)} similar past exception(s) caused incidents."
        predictions.append(
            f"Prediction: Keeping this exception active risks repeating failures seen in {', '.join(c.record_id for c in incident_citations)}."
        )
    elif exc["expiry_state"] == "expired" and harmless_citations and not incident_citations:
        recommendation = "restore_safeguard"
        confidence = "medium"
        headline = "Exception is expired; past similar exceptions were resolved harmlessly once restored."
        predictions.append(
            f"Prediction: Restoring the safeguard now is low-risk based on harmless closures in {', '.join(c.record_id for c in harmless_citations)}."
        )
    elif harmless_citations:
        recommendation = "renew_with_deadline"
        confidence = "medium"
        headline = "Similar past exceptions proved harmless when restored on schedule; set a strict check-in."
        predictions.append(
            f"Prediction: Short-term renewal is lower risk if the end condition is verified, matching {', '.join(c.record_id for c in harmless_citations)}."
        )
    else:
        recommendation = "restore_safeguard" if exc["expiry_state"] == "expired" else "renew_with_deadline"
        confidence = "low"
        headline = "No similar past records exist; verify the end condition with the owner."
        predictions.append(
            "Prediction: Cannot forecast historical risk because no matching past records exist in this workspace."
        )

    cite_clause = (
        f"Cited records: {', '.join(cited_ids)}."
        if cited_ids
        else "No matching past records found in SQLite memory."
    )
    text = f"{headline} {cite_clause} Human review is required before changing any safeguard."

    return AdviceResult(
        memory_on=True,
        recommendation=recommendation,  # type: ignore[arg-type]
        confidence=confidence,  # type: ignore[arg-type]
        headline=headline,
        facts=facts,
        predictions=predictions,
        text=text,
        cited_ids=cited_ids,
        citations=verified_citations,
        repeat_flag=repeat_flag,
        notice=f"Memory ON: grounded in {len(cited_ids)} verified SQLite record(s).",
    )
