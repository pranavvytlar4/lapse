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
      <p className="py-2 text-xs text-ink-muted">
        {emptyMessage || "No similar past records exist in this workspace."}
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {citations.map((c) => (
        <div
          key={c.record_id}
          className="rounded-xl border border-line bg-bg-subtle/60 p-3.5 text-xs transition-colors hover:border-line-strong"
        >
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                {c.record_id}
              </code>
              <Link
                href={`/exceptions/${encodeURIComponent(c.record_id)}`}
                className="inline-flex items-center gap-1 font-semibold text-ink underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent"
              >
                {c.title}
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="flex items-center gap-1.5">
              {c.caused_problem === true && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 font-medium text-rose-600 dark:text-rose-300">
                  <AlertCircle className="h-3 w-3" />
                  Caused problem
                </span>
              )}
              {c.caused_problem === false && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Harmless
                </span>
              )}
              <span className="rounded-full border border-line bg-bg-elev px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-muted">
                {Math.round(c.similarity_score * 100)}% match
              </span>
            </div>
          </div>

          <p className="font-medium text-ink">{c.outcome_summary}</p>
          <p className="mt-1 text-ink-muted">{c.memory_text}</p>

          <div className="mt-2 flex flex-wrap gap-3 font-mono text-[10px] text-ink-muted">
            <span>System: {c.system}</span>
            <span>Owner: {c.owner}</span>
            <span>Date: {c.occurred_at.slice(0, 10)}</span>
            {c.matched_terms.length > 0 && <span>Matched: {c.matched_terms.join(", ")}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
