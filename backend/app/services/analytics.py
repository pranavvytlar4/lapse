from __future__ import annotations

from collections import defaultdict
from typing import Any

from .repeat_detector import detect_repeated_systems


def compute_workspace_analytics(all_exceptions: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Compute deterministic workspace risk & hygiene metrics, 12-month trend,
    and category breakdown in plain Python.
    """
    total = len(all_exceptions)
    expired = sum(1 for e in all_exceptions if e["expiry_state"] == "expired")
    upcoming = sum(1 for e in all_exceptions if e["expiry_state"] == "upcoming")
    active = sum(1 for e in all_exceptions if e["expiry_state"] == "active")
    resolved = sum(1 for e in all_exceptions if e["expiry_state"] == "resolved")
    incidents = sum(
        1 for e in all_exceptions if any(o.get("caused_problem") is True for o in e.get("outcomes", []))
    )
    harmless = sum(
        1
        for e in all_exceptions
        if not any(o.get("caused_problem") is True for o in e.get("outcomes", []))
        and any(o.get("caused_problem") is False for o in e.get("outcomes", []))
    )

    flags = detect_repeated_systems(all_exceptions)
    repeated_systems = [f for f in flags.values() if f.is_repeated]

    # Hygiene score (0-100): penalize expired critical/high items, open incidents, and repeated systems
    score = 100
    for e in all_exceptions:
        if e["expiry_state"] == "expired":
            if e["severity"] == "critical":
                score -= 14
            elif e["severity"] == "high":
                score -= 9
            else:
                score -= 5
        elif e["expiry_state"] == "upcoming" and e["severity"] in ("critical", "high"):
            score -= 3
    score -= len(repeated_systems) * 6
    hygiene_score = max(0, min(100, score))

    by_category: dict[str, dict[str, int]] = {}
    for cat in ("disabled_security_check", "skipped_test", "muted_alert", "extra_access"):
        cat_items = [e for e in all_exceptions if e["category"] == cat]
        by_category[cat] = {
            "total": len(cat_items),
            "open": sum(1 for e in cat_items if e["status"] != "resolved"),
            "incidents": sum(
                1 for e in cat_items if any(o.get("caused_problem") is True for o in e.get("outcomes", []))
            ),
        }

    monthly_map: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "incidents": 0, "harmless": 0})
    for e in all_exceptions:
        month_key = e["created_at"][:7]  # YYYY-MM
        monthly_map[month_key]["total"] += 1
        if any(o.get("caused_problem") is True for o in e.get("outcomes", [])):
            monthly_map[month_key]["incidents"] += 1
        elif any(o.get("caused_problem") is False for o in e.get("outcomes", [])):
            monthly_map[month_key]["harmless"] += 1

    monthly_trend = [
        {"month": m, **monthly_map[m]} for m in sorted(monthly_map.keys())[-12:]
    ]

    return {
        "hygiene_score": hygiene_score,
        "total": total,
        "expired": expired,
        "upcoming": upcoming,
        "active": active,
        "resolved": resolved,
        "incidents": incidents,
        "harmless": harmless,
        "repeated_system_count": len(repeated_systems),
        "by_category": by_category,
        "monthly_trend": monthly_trend,
    }


def render_audit_markdown(workspace_id: str, all_exceptions: list[dict[str, Any]]) -> str:
    """Render a clean, human-readable Markdown audit report of exceptions & outcomes."""
    analytics = compute_workspace_analytics(all_exceptions)
    flags = detect_repeated_systems(all_exceptions)
    repeated = [f for f in flags.values() if f.is_repeated]

    lines: list[str] = [
        f"# LAPSE Engineering Exception Audit Report",
        f"- **Workspace**: `{workspace_id}`",
        f"- **Hygiene Score**: **{analytics['hygiene_score']}/100**",
        f"- **Total Exceptions**: {analytics['total']} (Expired: {analytics['expired']}, Upcoming: {analytics['upcoming']}, Active: {analytics['active']}, Resolved: {analytics['resolved']})",
        f"- **Recorded Incidents**: {analytics['incidents']} | **Harmless**: {analytics['harmless']}",
        "",
        "## Repeated Exception Patterns (Root-Cause Candidates)",
    ]
    if not repeated:
        lines.append("- None detected.")
    else:
        for rep in repeated:
            lines.append(
                f"- **{rep.system}**: {rep.total_exceptions} total ({rep.open_exceptions} open, {rep.incident_count} incidents) — {rep.suggestion}"
            )

    lines.extend(["", "## Open / Expired Exceptions"])
    open_items = [e for e in all_exceptions if e["status"] != "resolved"]
    if not open_items:
        lines.append("- No open exceptions.")
    else:
        for e in open_items:
            lines.append(
                f"- **[{e['expiry_state'].upper()}] {e['title']}** (`{e['id']}`) | System: `{e['system']}` | Owner: {e['owner']} | Severity: {e['severity']} | Due: {e['expires_at']}"
            )
            lines.append(f"  - Reason: {e['reason']}")
            lines.append(f"  - End Condition: {e['end_condition']}")

    lines.extend(["", "## Historical Incidents"])
    inc_items = [
        e for e in all_exceptions if any(o.get("caused_problem") is True for o in e.get("outcomes", []))
    ]
    if not inc_items:
        lines.append("- None recorded.")
    else:
        for e in inc_items:
            inc_notes = "; ".join(
                o["notes"] for o in e.get("outcomes", []) if o.get("caused_problem") is True
            )
            lines.append(f"- **{e['title']}** (`{e['id']}`, `{e['system']}`): {inc_notes}")

    return "\n".join(lines) + "\n"
