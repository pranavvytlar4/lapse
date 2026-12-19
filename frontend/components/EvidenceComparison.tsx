"use client";

import type { AdviceResult, EvidenceComparisonResponse } from "@/lib/api";
import { MemoryCitations } from "./MemoryCitations";

const REC_STYLES: Record<string, string> = {
  restore_safeguard:
    "border-l-2 border-emerald-500 bg-emerald-500/[0.06] text-emerald-800 dark:text-emerald-200",
  renew_with_deadline:
    "border-l-2 border-amber-500 bg-amber-500/[0.06] text-amber-800 dark:text-amber-200",
  escalate_root_cause:
    "border-l-2 border-rose-500 bg-rose-500/[0.06] text-rose-800 dark:text-rose-200",
};

function AdviceColumn({ result }: { result: AdviceResult }) {
  return (
    <div
      className={`space-y-4 border-l-2 pl-4 transition-colors ${
        result.memory_on
          ? "border-violet-500/70"
          : "border-slate-300/80 dark:border-white/15"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
            result.memory_on
              ? "text-violet-700 dark:text-violet-300"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              result.memory_on ? "bg-violet-500" : "bg-slate-400 dark:bg-slate-600"
            }`}
          />
          {result.memory_on ? "Memory ON (SQLite Recall)" : "Memory OFF (Isolated)"}
        </span>
        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {result.confidence} confidence
        </span>
      </div>

      <div
        className={`px-3.5 py-2 text-xs font-semibold ${
          REC_STYLES[result.recommendation] ||
          "border-l-2 border-slate-400 text-slate-800 dark:text-slate-200"
        }`}
      >
        {result.recommendation.replace(/_/g, " ").toUpperCase()} — {result.headline}
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          Facts (Observed Records)
        </div>
        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
          {result.facts.map((fact, idx) => (
            <li key={idx}>{fact}</li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
          Predictions (Risk Forecast)
        </div>
        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
          {result.predictions.map((pred, idx) => (
            <li key={idx}>{pred}</li>
          ))}
        </ul>
      </div>

      {result.memory_on && (
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
    <div className="space-y-5">
      <div
        className={`border-l-2 px-4 py-2 text-xs font-medium ${
          data.memory_changed_recommendation
            ? "border-violet-500 bg-violet-500/[0.06] text-violet-900 dark:text-violet-100"
            : "border-blue-500 bg-blue-500/[0.06] text-blue-900 dark:text-blue-100"
        }`}
      >
        <span className="font-bold">What memory changed: </span>
        {data.change_summary}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <AdviceColumn result={data.without_memory} />
        <AdviceColumn result={data.with_memory} />
      </div>
    </div>
  );
}
