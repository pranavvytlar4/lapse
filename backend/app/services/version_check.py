from __future__ import annotations

import re
from typing import Optional

from packaging.requirements import InvalidRequirement, Requirement
from packaging.specifiers import InvalidSpecifier, SpecifierSet
from packaging.utils import canonicalize_name
from packaging.version import InvalidVersion, Version

from ..schemas.exceptions import DependencyCheckResponse, StructuredCondition


def _extract_exact_pin(spec_set: SpecifierSet) -> Optional[Version]:
    specs = list(spec_set)
    if len(specs) == 1 and specs[0].operator in ("==", "==="):
        ver_str = specs[0].version
        if "*" not in ver_str:
            try:
                return Version(ver_str)
            except InvalidVersion:
                return None
    return None


def _compare_ranges(found_spec: SpecifierSet, required_spec: SpecifierSet) -> str:
    """Compare PEP 440 SpecifierSets in plain Python: MET, NOT MET, or CAN'T TELL."""
    exact = _extract_exact_pin(found_spec)
    if exact is not None:
        return "MET" if exact in required_spec else "NOT MET"

    if not str(found_spec):
        return "CAN'T TELL"

    found_min: Optional[tuple[Version, bool]] = None
    found_max: Optional[tuple[Version, bool]] = None

    for s in found_spec:
        if "*" in s.version:
            return "CAN'T TELL"
        try:
            v = Version(s.version)
        except InvalidVersion:
            return "CAN'T TELL"
        if s.operator == ">=":
            if found_min is None or v > found_min[0]:
                found_min = (v, True)
        elif s.operator == ">":
            if found_min is None or v >= found_min[0]:
                found_min = (v, False)
        elif s.operator == "<=":
            if found_max is None or v < found_max[0]:
                found_max = (v, True)
        elif s.operator == "<":
            if found_max is None or v <= found_max[0]:
                found_max = (v, False)
        elif s.operator == "~=":
            if found_min is None or v > found_min[0]:
                found_min = (v, True)
            parts = list(v.release)
            if len(parts) >= 2:
                upper_parts = parts[:-1]
                upper_parts[-1] += 1
                upper_v = Version(".".join(str(p) for p in upper_parts))
                if found_max is None or upper_v <= found_max[0]:
                    found_max = (upper_v, False)
        else:
            return "CAN'T TELL"

    req_specs = list(required_spec)
    if not req_specs:
        return "CAN'T TELL"

    all_satisfy = True
    any_impossible = False

    for req_s in req_specs:
        if "*" in req_s.version:
            return "CAN'T TELL"
        try:
            rv = Version(req_s.version)
        except InvalidVersion:
            return "CAN'T TELL"

        if req_s.operator in (">=", ">"):
            req_inc = req_s.operator == ">="
            if found_min is None:
                all_satisfy = False
            else:
                fv, f_inc = found_min
                if fv < rv or (fv == rv and not req_inc and f_inc):
                    all_satisfy = False
            if found_max is not None:
                mv, m_inc = found_max
                if mv < rv or (mv == rv and (not m_inc or not req_inc)):
                    any_impossible = True
        elif req_s.operator in ("<=", "<"):
            req_inc = req_s.operator == "<="
            if found_max is None:
                all_satisfy = False
            else:
                mv, m_inc = found_max
                if mv > rv or (mv == rv and not req_inc and m_inc):
                    all_satisfy = False
            if found_min is not None:
                fv, f_inc = found_min
                if fv > rv or (fv == rv and (not f_inc or not req_inc)):
                    any_impossible = True
        elif req_s.operator in ("==", "==="):
            if rv not in found_spec:
                any_impossible = True
            if found_min is None or found_max is None or found_min[0] != rv or found_max[0] != rv:
                all_satisfy = False
        else:
            return "CAN'T TELL"

    if any_impossible:
        return "NOT MET"
    if all_satisfy:
        return "MET"
    return "CAN'T TELL"


def _parse_requirements_lines(requirements_txt: str) -> list[tuple[str, Requirement]]:
    parsed: list[tuple[str, Requirement]] = []
    for raw_line in requirements_txt.splitlines():
        line = re.split(r"\s+#", raw_line, maxsplit=1)[0].strip()
        if not line or line.startswith("#") or line.startswith(("-", "--")):
            continue
        line = line.split("\\")[0].strip()
        if not line:
            continue
        try:
            req = Requirement(line)
            parsed.append((raw_line.strip(), req))
        except InvalidRequirement:
            continue
    return parsed


def evaluate_dependencies(
    condition: StructuredCondition,
    requirements_txt: str,
    exception_id: str | None = None,
    exception_title: str | None = None,
    system: str | None = None,
) -> DependencyCheckResponse:
    """Evaluate requirements.txt against a StructuredCondition using plain Python code."""
    if condition.condition_type != "dependency_version":
        return DependencyCheckResponse(
            exception_id=exception_id,
            exception_title=exception_title,
            system=system,
            verdict="CAN'T TELL",
            package_name=condition.package_name,
            required_specifier=condition.version_specifier,
            explanation=(
                f"Condition type is '{condition.condition_type}', which cannot be proven from requirements.txt."
            ),
        )

    if not condition.package_name or not condition.version_specifier:
        return DependencyCheckResponse(
            exception_id=exception_id,
            exception_title=exception_title,
            system=system,
            verdict="CAN'T TELL",
            package_name=condition.package_name,
            required_specifier=condition.version_specifier,
            explanation="Condition is missing a package name or version specifier.",
        )

    try:
        required_spec = SpecifierSet(condition.version_specifier)
    except InvalidSpecifier:
        return DependencyCheckResponse(
            exception_id=exception_id,
            exception_title=exception_title,
            system=system,
            verdict="CAN'T TELL",
            package_name=condition.package_name,
            required_specifier=condition.version_specifier,
            explanation=f"Invalid version specifier '{condition.version_specifier}' in condition.",
        )

    target_name = canonicalize_name(condition.package_name)
    matches = [
        (raw, req)
        for raw, req in _parse_requirements_lines(requirements_txt)
        if canonicalize_name(req.name) == target_name
    ]

    if not matches:
        return DependencyCheckResponse(
            exception_id=exception_id,
            exception_title=exception_title,
            system=system,
            verdict="CAN'T TELL",
            package_name=condition.package_name,
            required_specifier=condition.version_specifier,
            explanation=(
                f"'{condition.package_name}' is not listed in requirements.txt, so the file does not prove its version."
            ),
        )

    if len(matches) > 1:
        lines = ", ".join(raw for raw, _ in matches)
        return DependencyCheckResponse(
            exception_id=exception_id,
            exception_title=exception_title,
            system=system,
            verdict="CAN'T TELL",
            package_name=condition.package_name,
            required_specifier=condition.version_specifier,
            found_line=lines,
            explanation=f"Multiple entries for '{condition.package_name}' ({lines}) make the active version ambiguous.",
        )

    raw_line, req = matches[0]
    found_spec_str = str(req.specifier) or "(unpinned)"
    verdict = _compare_ranges(req.specifier, required_spec)

    if verdict == "MET":
        explanation = f"MET: '{raw_line}' satisfies '{condition.package_name}{condition.version_specifier}'."
    elif verdict == "NOT MET":
        explanation = f"NOT MET: '{raw_line}' does not satisfy '{condition.package_name}{condition.version_specifier}'."
    else:
        explanation = (
            f"CAN'T TELL: '{raw_line}' uses '{found_spec_str}', which does not conclusively prove "
            f"'{condition.version_specifier}'."
        )

    return DependencyCheckResponse(
        exception_id=exception_id,
        exception_title=exception_title,
        system=system,
        verdict=verdict,  # type: ignore[arg-type]
        package_name=condition.package_name,
        required_specifier=condition.version_specifier,
        found_line=raw_line,
        found_specifier=found_spec_str,
        explanation=explanation,
    )
