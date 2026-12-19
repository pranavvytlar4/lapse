"use client";

import type {
  ExceptionCategory,
  ExceptionSeverity,
  ExpiryState,
  MemoryStatus,
} from "@/lib/api";

const CATEGORY_LABELS: Record<ExceptionCategory, string> = {
  disabled_security_check: "Security check",
  skipped_test: "Skipped test",
  muted_alert: "Muted alert",
  extra_access: "Extra access",
};

const EXPIRY_CLASSES: Record<ExpiryState, string> = {
  expired: "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300",
  upcoming: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  active: "border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  resolved: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

const EXPIRY_DOT: Record<ExpiryState, string> = {
  expired: "bg-rose-500",
  upcoming: "bg-amber-500",
  active: "bg-cyan-500",
  resolved: "bg-emerald-500",
};

const SEVERITY_CLASSES: Record<ExceptionSeverity, string> = {
  critical: "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-200",
  high: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  medium: "border-line bg-bg-subtle text-ink-muted",
  low: "border-line bg-bg-subtle/60 text-ink-muted",
};

export function ExpiryBadge({ state }: { state: ExpiryState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${EXPIRY_CLASSES[state]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${EXPIRY_DOT[state]}`} />
      {state}
    </span>
  );
}

export function CategoryBadge({ category }: { category: ExceptionCategory }) {
  return (
    <span className="inline-flex items-center rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: ExceptionSeverity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_CLASSES[severity]}`}
    >
      {severity}
    </span>
  );
}

export function MemoryStatusBadge({ status }: { status: MemoryStatus }) {
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
        Memory pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Memory synced
    </span>
  );
}
