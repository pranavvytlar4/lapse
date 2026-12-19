from __future__ import annotations

import re
from typing import Any

from ..schemas.exceptions import ExceptionCategory, ExceptionSeverity, StructuredCondition


class BypassFinding:
    def __init__(
        self,
        title: str,
        category: ExceptionCategory,
        system: str,
        severity: ExceptionSeverity,
        description: str,
        reason_hint: str,
        condition: StructuredCondition,
        matched_line: str,
    ) -> None:
        self.title = title
        self.category = category
        self.system = system
        self.severity = severity
        self.description = description
        self.reason_hint = reason_hint
        self.condition = condition
        self.matched_line = matched_line


_PATTERNS: list[tuple[re.Pattern[str], ExceptionCategory, ExceptionSeverity, str, str]] = [
    (
        re.compile(r"(verify\s*=\s*False|ssl[_-]?verify\s*[:=]\s*false)", re.IGNORECASE),
        "disabled_security_check",
        "high",
        "TLS certificate verification disabled",
        "Re-enable TLS verification once valid certificate is installed",
    ),
    (
        re.compile(r"(#\s*nosec\b|nosemgrep|pip-audit.*--ignore|trivyignore)", re.IGNORECASE),
        "disabled_security_check",
        "high",
        "Security scanner suppression added",
        "Remove security scanner suppression after upstream fix or refactor",
    ),
    (
        re.compile(r"(@pytest\.mark\.skip|@unittest\.skip|it\.skip\(|describe\.skip\(|xit\()", re.IGNORECASE),
        "skipped_test",
        "medium",
        "Automated test skipped in suite",
        "Fix test flake or fixture and remove skip marker",
    ),
    (
        re.compile(r"(mute[_-]?alert|silence[_-]?alert|pagerduty.*mute|alertmanager.*silence)", re.IGNORECASE),
        "muted_alert",
        "high",
        "Monitoring alert silenced or muted",
        "Restore alert threshold once maintenance/traffic spike ends",
    ),
    (
        re.compile(r"(AdministratorAccess|s3:\*|Action[\"']?\s*:\s*[\"']\*|allow_origins.*\*|FLUSHDB)", re.IGNORECASE),
        "extra_access",
        "critical",
        "Broad or elevated access permission granted",
        "Revert to least-privilege scope after task completion",
    ),
]


def scan_code_for_bypasses(snippet: str, default_system: str = "app-service") -> list[dict[str, Any]]:
    """
    Plain-code scanner that inspects a PR diff, code snippet, or config block
    for common temporary engineering bypasses.
    """
    findings: list[dict[str, Any]] = []
    seen_categories: set[tuple[str, str]] = set()

    for idx, raw_line in enumerate(snippet.splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        for pattern, category, severity, title_prefix, hint in _PATTERNS:
            if pattern.search(line):
                key = (category, line[:60])
                if key in seen_categories:
                    continue
                seen_categories.add(key)

                # Detect optional package version or ticket on the same or nearby line
                pkg_match = re.search(
                    r"\b([a-zA-Z][a-zA-Z0-9_-]{2,30})\s*(>=|<=|==|<|>)\s*([0-9]+(?:\.[0-9]+){1,2})",
                    line,
                )
                ticket_match = re.search(r"\b([A-Z]{2,8}-[0-9]{1,6})\b", line)

                if pkg_match:
                    pkg = pkg_match.group(1).lower()
                    spec = f"{pkg_match.group(2)}{pkg_match.group(3)}"
                    cond = StructuredCondition(
                        condition_type="dependency_version",
                        summary=f"Restore safeguard once {pkg} {spec} is resolved",
                        package_name=pkg,
                        version_specifier=spec,
                        verification_hint=f"Check requirements.txt for {pkg}{spec}",
                    )
                elif ticket_match:
                    tkt = ticket_match.group(1)
                    cond = StructuredCondition(
                        condition_type="ticket_or_milestone",
                        summary=f"{hint} (tracked in {tkt})",
                        reference_ticket=tkt,
                        verification_hint=f"Verify {tkt} is closed before restoring",
                    )
                else:
                    cond = StructuredCondition(
                        condition_type="manual_review",
                        summary=hint,
                        verification_hint=f"Inspect line {idx} in {default_system} and confirm removal",
                    )

                findings.append(
                    {
                        "line_number": idx,
                        "matched_line": line[:180],
                        "title": f"{title_prefix} (line {idx})",
                        "category": category,
                        "severity": severity,
                        "system": default_system,
                        "description": f"Detected bypass pattern on line {idx}: {line[:120]}",
                        "reason_suggestion": f"Detected `{line[:80]}`. Explain why this bypass is needed and when to restore it.",
                        "condition": cond.model_dump(),
                    }
                )
                break

    return findings
