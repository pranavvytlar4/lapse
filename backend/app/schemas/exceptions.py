from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

ExceptionCategory = Literal[
    "disabled_security_check",
    "skipped_test",
    "muted_alert",
    "extra_access",
]

ExceptionSeverity = Literal["low", "medium", "high", "critical"]
ExceptionStatus = Literal["active", "expired", "resolved"]
MemoryStatus = Literal["synced", "pending"]
ExpiryState = Literal["expired", "upcoming", "active", "resolved"]

ConditionType = Literal[
    "dependency_version",
    "date_deadline",
    "ticket_or_milestone",
    "metric_threshold",
    "manual_review",
]

OutcomeType = Literal["renewed", "resolved", "incident", "harmless"]


class StructuredCondition(BaseModel):
    condition_type: ConditionType
    summary: str = Field(..., min_length=3, max_length=300)
    package_name: Optional[str] = Field(default=None, max_length=120)
    version_specifier: Optional[str] = Field(default=None, max_length=80)
    target_date: Optional[str] = Field(default=None, max_length=40)
    reference_ticket: Optional[str] = Field(default=None, max_length=80)
    verification_hint: str = Field(..., min_length=3, max_length=300)

    @field_validator("package_name", "version_specifier", "target_date", "reference_ticket", mode="before")
    @classmethod
    def blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return value


class ParseReasonRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: ExceptionCategory
    system: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=1500)
    reason: str = Field(..., min_length=5, max_length=2000)
    end_condition_hint: Optional[str] = Field(default=None, max_length=400)


class ParseReasonResponse(BaseModel):
    status: Literal["parsed", "manual_fallback"]
    condition: StructuredCondition
    attempts: int
    fallback_used: bool
    message: str


class ExceptionCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: ExceptionCategory
    description: str = Field(..., min_length=3, max_length=1500)
    owner: str = Field(..., min_length=1, max_length=120)
    system: str = Field(..., min_length=1, max_length=120)
    reason: str = Field(..., min_length=5, max_length=2000)
    end_condition: str = Field(..., min_length=3, max_length=400)
    condition: StructuredCondition
    severity: ExceptionSeverity = "medium"
    approved_by: str = Field(..., min_length=1, max_length=120)
    evidence_note: str = Field(default="", max_length=1000)
    expires_at: str = Field(..., min_length=4, max_length=40)
    review_by: str = Field(..., min_length=4, max_length=40)
    simulate_memory_failure: bool = False


class OutcomeRecord(BaseModel):
    id: str
    exception_id: str
    type: OutcomeType
    resolution: str
    decided_by: str
    notes: str
    caused_problem: Optional[bool] = None
    memory_status: MemoryStatus
    created_at: str


class OutcomeCreateRequest(BaseModel):
    type: OutcomeType
    resolution: str = Field(..., min_length=2, max_length=300)
    decided_by: str = Field(..., min_length=1, max_length=120)
    notes: str = Field(..., min_length=3, max_length=2000)
    caused_problem: Optional[bool] = None
    new_review_by: Optional[str] = Field(default=None, max_length=40)
    new_expires_at: Optional[str] = Field(default=None, max_length=40)
    simulate_memory_failure: bool = False


class RepeatFlag(BaseModel):
    system: str
    total_exceptions: int
    open_exceptions: int
    incident_count: int
    record_ids: list[str]
    is_repeated: bool
    suggestion: str


class RecommendationRecord(BaseModel):
    id: str
    exception_id: str
    memory_on: bool
    recommendation: str
    confidence: str
    text: str
    cited_ids: list[str]
    created_at: str


class ExceptionRecord(BaseModel):
    id: str
    workspace_id: str
    sample_key: Optional[str] = None
    title: str
    category: ExceptionCategory
    description: str
    owner: str
    system: str
    reason: str
    condition: StructuredCondition
    end_condition: str
    severity: ExceptionSeverity
    status: ExceptionStatus
    expiry_state: ExpiryState
    approved_by: str
    evidence_note: str
    memory_status: MemoryStatus
    created_at: str
    expires_at: str
    review_by: str
    resolved_at: Optional[str] = None
    updated_at: str
    outcomes: list[OutcomeRecord] = Field(default_factory=list)
    recommendations: list[RecommendationRecord] = Field(default_factory=list)
    repeat_flag: Optional[RepeatFlag] = None


class SampleLoadResponse(BaseModel):
    inserted: int
    already_present: int
    total_in_workspace: int
    message: str


class MemoryCitation(BaseModel):
    record_id: str
    title: str
    system: str
    category: ExceptionCategory
    owner: str
    status: ExceptionStatus
    caused_problem: Optional[bool] = None
    similarity_score: float
    matched_terms: list[str]
    memory_text: str
    outcome_summary: str
    occurred_at: str
    verified_in_store: bool = True


class RecallResponse(BaseModel):
    exception_id: str
    citations: list[MemoryCitation]
    message: str


class AdviceRequest(BaseModel):
    memory_on: bool = True


class AdviceResult(BaseModel):
    memory_on: bool
    recommendation: Literal["restore_safeguard", "renew_with_deadline", "escalate_root_cause"]
    confidence: Literal["high", "medium", "low"]
    headline: str
    facts: list[str]
    predictions: list[str]
    text: str
    cited_ids: list[str]
    citations: list[MemoryCitation]
    repeat_flag: Optional[RepeatFlag] = None
    notice: str


class EvidenceComparisonResponse(BaseModel):
    exception_id: str
    without_memory: AdviceResult
    with_memory: AdviceResult
    memory_changed_recommendation: bool
    change_summary: str


class DependencyCheckRequest(BaseModel):
    requirements_txt: str = Field(..., min_length=1, max_length=100000)


class DependencyCheckResponse(BaseModel):
    exception_id: Optional[str] = None
    exception_title: Optional[str] = None
    system: Optional[str] = None
    verdict: Literal["MET", "NOT MET", "CAN'T TELL"]
    package_name: Optional[str] = None
    required_specifier: Optional[str] = None
    found_line: Optional[str] = None
    found_specifier: Optional[str] = None
    explanation: str


class BatchDependencyCheckResponse(BaseModel):
    checked_count: int
    met_count: int
    not_met_count: int
    cant_tell_count: int
    results: list[DependencyCheckResponse]


class MonthlyTrendPoint(BaseModel):
    month: str
    total: int
    incidents: int
    harmless: int


class CategoryStats(BaseModel):
    total: int
    open: int
    incidents: int


class WorkspaceAnalyticsResponse(BaseModel):
    hygiene_score: int
    total: int
    expired: int
    upcoming: int
    active: int
    resolved: int
    incidents: int
    harmless: int
    repeated_system_count: int
    by_category: dict[str, CategoryStats]
    monthly_trend: list[MonthlyTrendPoint]


class AuditExportResponse(BaseModel):
    workspace_id: str
    markdown: str


class ScanSnippetRequest(BaseModel):
    snippet: str = Field(..., min_length=3, max_length=50000)
    default_system: str = Field(default="app-service", min_length=1, max_length=120)


class ScanFinding(BaseModel):
    line_number: int
    matched_line: str
    title: str
    category: ExceptionCategory
    severity: ExceptionSeverity
    system: str
    description: str
    reason_suggestion: str
    condition: StructuredCondition


class ScanSnippetResponse(BaseModel):
    finding_count: int
    findings: list[ScanFinding]

