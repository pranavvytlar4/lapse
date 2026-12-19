"use client";

import { getOrCreateWorkspaceId } from "./storage";

export type ExceptionCategory =
  | "disabled_security_check"
  | "skipped_test"
  | "muted_alert"
  | "extra_access";

export type ExceptionSeverity = "low" | "medium" | "high" | "critical";
export type ExceptionStatus = "active" | "expired" | "resolved";
export type ExpiryState = "expired" | "upcoming" | "active" | "resolved";
export type MemoryStatus = "synced" | "pending";
export type OutcomeType = "renewed" | "resolved" | "incident" | "harmless";
export type ConditionType =
  | "dependency_version"
  | "date_deadline"
  | "ticket_or_milestone"
  | "metric_threshold"
  | "manual_review";

export interface StructuredCondition {
  condition_type: ConditionType;
  summary: string;
  package_name: string | null;
  version_specifier: string | null;
  target_date: string | null;
  reference_ticket: string | null;
  verification_hint: string;
}

export interface OutcomeRecord {
  id: string;
  exception_id: string;
  type: OutcomeType;
  resolution: string;
  decided_by: string;
  notes: string;
  caused_problem: boolean | null;
  memory_status: MemoryStatus;
  created_at: string;
}

export interface RecommendationRecord {
  id: string;
  exception_id: string;
  memory_on: boolean;
  recommendation: string;
  confidence: string;
  text: string;
  cited_ids: string[];
  created_at: string;
}

export interface RepeatFlag {
  system: string;
  total_exceptions: number;
  open_exceptions: number;
  incident_count: number;
  record_ids: string[];
  is_repeated: boolean;
  suggestion: string;
}

export interface ExceptionRecord {
  id: string;
  workspace_id: string;
  sample_key: string | null;
  title: string;
  category: ExceptionCategory;
  description: string;
  owner: string;
  system: string;
  reason: string;
  condition: StructuredCondition;
  end_condition: string;
  severity: ExceptionSeverity;
  status: ExceptionStatus;
  expiry_state: ExpiryState;
  approved_by: string;
  evidence_note: string;
  memory_status: MemoryStatus;
  created_at: string;
  expires_at: string;
  review_by: string;
  resolved_at: string | null;
  updated_at: string;
  outcomes: OutcomeRecord[];
  recommendations: RecommendationRecord[];
  repeat_flag: RepeatFlag | null;
}

export interface SettingsTestResponse {
  workspace_id: string;
  ready: boolean;
  local_engine_ok: boolean;
  local_engine_message: string;
  local_memory_ok: boolean;
  local_memory_message: string;
  exception_count: number;
}

export interface SampleLoadResponse {
  inserted: number;
  already_present: number;
  total_in_workspace: number;
  message: string;
}

export interface ParseReasonResponse {
  status: "parsed" | "manual_fallback";
  condition: StructuredCondition;
  attempts: number;
  fallback_used: boolean;
  message: string;
}

export interface MemoryCitation {
  record_id: string;
  title: string;
  system: string;
  category: ExceptionCategory;
  owner: string;
  status: ExceptionStatus;
  caused_problem: boolean | null;
  similarity_score: number;
  matched_terms: string[];
  memory_text: string;
  outcome_summary: string;
  occurred_at: string;
  verified_in_store: boolean;
}

export interface RecallResponse {
  exception_id: string;
  citations: MemoryCitation[];
  message: string;
}

export interface AdviceResult {
  memory_on: boolean;
  recommendation: "restore_safeguard" | "renew_with_deadline" | "escalate_root_cause";
  confidence: "high" | "medium" | "low";
  headline: string;
  facts: string[];
  predictions: string[];
  text: string;
  cited_ids: string[];
  citations: MemoryCitation[];
  repeat_flag: RepeatFlag | null;
  notice: string;
}

export interface EvidenceComparisonResponse {
  exception_id: string;
  without_memory: AdviceResult;
  with_memory: AdviceResult;
  memory_changed_recommendation: boolean;
  change_summary: string;
}

export interface DependencyCheckResponse {
  exception_id: string | null;
  exception_title: string | null;
  system: string | null;
  verdict: "MET" | "NOT MET" | "CAN'T TELL";
  package_name: string | null;
  required_specifier: string | null;
  found_line: string | null;
  found_specifier: string | null;
  explanation: string;
}

export interface BatchDependencyCheckResponse {
  checked_count: number;
  met_count: number;
  not_met_count: number;
  cant_tell_count: number;
  results: DependencyCheckResponse[];
}

export interface MonthlyTrendPoint {
  month: string;
  total: number;
  incidents: number;
  harmless: number;
}

export interface CategoryStats {
  total: number;
  open: number;
  incidents: number;
}

export interface WorkspaceAnalyticsResponse {
  hygiene_score: number;
  total: number;
  expired: number;
  upcoming: number;
  active: number;
  resolved: number;
  incidents: number;
  harmless: number;
  repeated_system_count: number;
  by_category: Record<string, CategoryStats>;
  monthly_trend: MonthlyTrendPoint[];
}

export interface AuditExportResponse {
  workspace_id: string;
  markdown: string;
}

export interface ScanFinding {
  line_number: number;
  matched_line: string;
  title: string;
  category: ExceptionCategory;
  severity: ExceptionSeverity;
  system: string;
  description: string;
  reason_suggestion: string;
  condition: StructuredCondition;
}

export interface ScanSnippetResponse {
  finding_count: number;
  findings: ScanFinding[];
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const workspaceId = getOrCreateWorkspaceId();

  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("X-Workspace-Id", workspaceId);

  const response = await fetch(path, { ...options, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const data = await response.json();
      const detail = data?.detail ?? data;
      if (typeof detail === "string") {
        message = detail;
      } else if (detail && typeof detail === "object") {
        message = detail.message || message;
        code = detail.code;
      }
    } catch {
      // keep default message
    }
    throw new ApiError(message, response.status, code);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getSettingsStatus: () => apiFetch<SettingsTestResponse>("/api/settings/status"),
  testSettings: () =>
    apiFetch<SettingsTestResponse>("/api/settings/test", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listExceptions: (params?: { status?: string; category?: string; system?: string; expiry_state?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all") qs.set("status", params.status);
    if (params?.category && params.category !== "all") qs.set("category", params.category);
    if (params?.system) qs.set("system", params.system);
    if (params?.expiry_state && params.expiry_state !== "all") qs.set("expiry_state", params.expiry_state);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<ExceptionRecord[]>(`/api/exceptions${suffix}`);
  },

  listRepeats: () => apiFetch<RepeatFlag[]>("/api/exceptions/repeats"),

  getAnalytics: () => apiFetch<WorkspaceAnalyticsResponse>("/api/exceptions/analytics"),

  exportAuditReport: () => apiFetch<AuditExportResponse>("/api/exceptions/export"),

  scanSnippet: (snippet: string, defaultSystem: string) =>
    apiFetch<ScanSnippetResponse>("/api/exceptions/scan-snippet", {
      method: "POST",
      body: JSON.stringify({ snippet, default_system: defaultSystem }),
    }),

  loadSampleData: () => apiFetch<SampleLoadResponse>("/api/exceptions/sample", { method: "POST" }),

  parseReason: (payload: {
    title: string;
    category: ExceptionCategory;
    system: string;
    description: string;
    reason: string;
    end_condition_hint?: string;
  }) =>
    apiFetch<ParseReasonResponse>("/api/exceptions/parse-reason", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createException: (payload: {
    title: string;
    category: ExceptionCategory;
    description: string;
    owner: string;
    system: string;
    reason: string;
    end_condition: string;
    condition: StructuredCondition;
    severity: ExceptionSeverity;
    approved_by: string;
    evidence_note: string;
    expires_at: string;
    review_by: string;
  }) =>
    apiFetch<ExceptionRecord>("/api/exceptions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getException: (id: string) =>
    apiFetch<ExceptionRecord>(`/api/exceptions/${encodeURIComponent(id)}`),

  retryMemory: (id: string) =>
    apiFetch<ExceptionRecord>(`/api/exceptions/${encodeURIComponent(id)}/retry-memory`, {
      method: "POST",
    }),

  recallSimilar: (id: string) =>
    apiFetch<RecallResponse>(`/api/exceptions/${encodeURIComponent(id)}/recall`),

  getAdvice: (id: string, memoryOn: boolean) =>
    apiFetch<AdviceResult>(`/api/exceptions/${encodeURIComponent(id)}/advice`, {
      method: "POST",
      body: JSON.stringify({ memory_on: memoryOn }),
    }),

  getEvidence: (id: string) =>
    apiFetch<EvidenceComparisonResponse>(`/api/exceptions/${encodeURIComponent(id)}/evidence`),

  checkDependencies: (id: string, requirementsTxt: string) =>
    apiFetch<DependencyCheckResponse>(
      `/api/exceptions/${encodeURIComponent(id)}/check-dependencies`,
      {
        method: "POST",
        body: JSON.stringify({ requirements_txt: requirementsTxt }),
      }
    ),

  checkAllDependencies: (requirementsTxt: string) =>
    apiFetch<BatchDependencyCheckResponse>("/api/dependencies/check-all", {
      method: "POST",
      body: JSON.stringify({ requirements_txt: requirementsTxt }),
    }),

  recordOutcome: (
    id: string,
    payload: {
      type: OutcomeType;
      resolution: string;
      decided_by: string;
      notes: string;
      caused_problem: boolean | null;
      new_review_by?: string | null;
      new_expires_at?: string | null;
    }
  ) =>
    apiFetch<ExceptionRecord>(`/api/exceptions/${encodeURIComponent(id)}/outcomes`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
