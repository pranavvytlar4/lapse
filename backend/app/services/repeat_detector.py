from __future__ import annotations

from typing import Any

from ..schemas.exceptions import RepeatFlag


def detect_repeated_systems(all_exceptions: list[dict[str, Any]]) -> dict[str, RepeatFlag]:
    """
    Plain-code repeat exception detector (Step 10).
    Flags systems with >= 3 total exceptions or >= 2 incidents and suggests root-cause fixes.
    """
    grouped: dict[str, list[dict[str, Any]]] = {}
    for exc in all_exceptions:
        sys_key = exc["system"].strip()
        grouped.setdefault(sys_key, []).append(exc)

    flags: dict[str, RepeatFlag] = {}
    for system, items in grouped.items():
        total = len(items)
        open_count = sum(1 for i in items if i["status"] != "resolved")
        incident_count = sum(
            1 for i in items if any(o.get("caused_problem") is True for o in i.get("outcomes", []))
        )
        is_repeated = total >= 3 or (total >= 2 and incident_count >= 1)
        record_ids = [i["id"] for i in items]

        if is_repeated:
            suggestion = (
                f"Repeated exceptions on '{system}' ({total} total, {open_count} open, "
                f"{incident_count} incident(s)). Address the underlying systemic root cause "
                "instead of approving another temporary bypass."
            )
        else:
            suggestion = f"{total} exception(s) recorded on '{system}'; no repeat pattern detected."

        flags[system] = RepeatFlag(
            system=system,
            total_exceptions=total,
            open_exceptions=open_count,
            incident_count=incident_count,
            record_ids=record_ids,
            is_repeated=is_repeated,
            suggestion=suggestion,
        )
    return flags
