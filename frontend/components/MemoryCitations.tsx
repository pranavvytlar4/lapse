"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import type { MemoryCitation } from "@/lib/api";

interface MemoryCitationsProps {
  citations: MemoryCitation[];
  emptyMessage?: string;
}

export function MemoryCitations({ citations, emptyMessage }: MemoryCitationsProps) {
  if (!citations.length) {
    return (
      <p className="py-2 text-xs text-slate-600 dark:text-slate-400">
        {emptyMessage || "No similar past records exist in this workspace."}
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-200/70 dark:divide-white/10">
      {citations.map((c) => (
        <div
          key={c.record_id}
          className="border-l-2 border-transparent py-3.5 pl-3 text-xs transition-colors hover:border-blue-500/70 hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025]"
        >
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-md bg-blue-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
                {c.record_id}
              </code>
              <Link
                href={`/exceptions/${encodeURIComponent(c.record_id)}`}
                className="inline-flex items-center gap-1 font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-blue-600 dark:text-slate-100 dark:decoration-slate-600 dark:hover:text-blue-300"
              >
                {c.title}
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="flex items-center gap-1.5">
              {c.caused_problem === true && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
                  <AlertCircle className="h-3 w-3" />
                  Caused problem
                </span>
              )}
              {c.caused_problem === false && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Harmless
                </span>
              )}
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {Math.round(c.similarity_score * 100)}% match
              </span>
            </div>
          </div>

          <p className="font-medium text-slate-800 dark:text-slate-200">{c.outcome_summary}</p>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{c.memory_text}</p>

          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span>System: {c.system}</span>
            <span>Owner: {c.owner}</span>
            <span>Date: {c.occurred_at.slice(0, 10)}</span>
            {c.matched_terms.length > 0 && (
              <span>Matched: {c.matched_terms.join(", ")}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
