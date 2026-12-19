"use client";

import type { AdviceResult, EvidenceComparisonResponse } from "@/lib/api";
import { MemoryCitations } from "./MemoryCitations";

const REC_STYLES: Record<string, string> = {
  restore_safeguard:
    "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  renew_with_deadline:
    "border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-200",
  escalate_root_cause:
    "border border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-200",
};

function AdviceColumn({ result }: { result: AdviceResult }) {
  return (
    <div
      className={`space-y-4 rounded-2xl border p-5 transition-colors ${
        result.memory_on
          ? "border-accent/30 bg-accent/[0.04]"
          : "border-line bg-bg-subtle/50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${
            result.memory_on ? "text-accent" : "text-ink-muted"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              result.memory_on ? "bg-accent" : "bg-ink-muted/60"
            }`}
          />
          {result.memory_on ? "Memory ON (SQLite Recall)" : "Memory OFF (Isolated)"}
        </span>
        <span className="rounded-full border border-line bg-bg-elev px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
          {result.confidence} confidence
        </span>
      </div>

      <div
        className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
          REC_STYLES[result.recommendation] || "border border-line bg-bg-elev text-ink"
        }`}
      >
        {result.recommendation.replace(/_/g, " ").toUpperCase()} — {result.headline}
      </div>

      <div>
        <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-2">
          Facts (Observed Records)
        </div>
        <ul className="list-disc space-y-1 pl-4 text-xs text-ink/90">
          {result.facts.map((fact, idx) => (
            <li key={idx}>{fact}</li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
          Predictions (Risk Forecast)
        </div>
        <ul className="list-disc space-y-1 pl-4 text-xs text-ink/90">
          {result.predictions.map((pred, idx) => (
            <li key={idx}>{pred}</li>
          ))}
        </ul>
      </div>

      {result.memory_on && (
        <div>
          <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Cited Stored Records ({result.citations.length})
          </div>
          <MemoryCitations citations={result.citations} />
        </div>
      )}
    </div>
  );
}

export function EvidenceComparison({ data }: { data: EvidenceComparisonResponse }) {
  return (
    <div className="space-y-4">
      <div
        className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
          data.memory_changed_recommendation
            ? "border-accent/30 bg-accent/10 text-ink"
            : "border-cyan-500/25 bg-cyan-500/10 text-ink"
        }`}
      >
        <span className="font-semibold">What memory changed: </span>
        {data.change_summary}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdviceColumn result={data.without_memory} />
        <AdviceColumn result={data.with_memory} />
      </div>
    </div>
  );
}
