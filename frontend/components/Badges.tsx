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
  expired:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
  upcoming:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
  active:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/35 dark:bg-blue-500/15 dark:text-blue-300",
  resolved:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
};

const EXPIRY_DOT: Record<ExpiryState, string> = {
  expired: "bg-rose-500 dark:bg-rose-400",
  upcoming: "bg-amber-500 dark:bg-amber-400",
  active: "bg-blue-500 dark:bg-blue-400",
  resolved: "bg-emerald-500 dark:bg-emerald-400",
};

const SEVERITY_CLASSES: Record<ExceptionSeverity, string> = {
  critical:
    "border-rose-300 bg-rose-100/80 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200",
  high: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
  medium:
    "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  low: "border-slate-200/80 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
};

export function ExpiryBadge({ state }: { state: ExpiryState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${EXPIRY_CLASSES[state]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${EXPIRY_DOT[state]}`} />
      {state}
    </span>
  );
}

export function CategoryBadge({ category }: { category: ExceptionCategory }) {
  return (
    <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200">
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
        Memory pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
      Memory synced
    </span>
  );
}
