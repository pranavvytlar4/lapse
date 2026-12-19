"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, FileCode2, HelpCircle, Play, Upload, XCircle } from "lucide-react";
import { KeyBanner } from "@/components/KeyBanner";
import { BlurFade } from "@/components/SpotlightCard";
import { api, type BatchDependencyCheckResponse } from "@/lib/api";

const MAX_UPLOAD_BYTES = 100_000;

const UPGRADED_SAMPLE = `fastapi==0.115.6
cryptography==43.0.1
urllib3==2.2.3
pyjwt==2.9.0
pillow==10.3.0
requests==2.32.3
mypy-protobuf==3.6.0
`;

const OUTDATED_SAMPLE = `fastapi==0.115.6
cryptography==41.0.7
urllib3==2.0.7
pyjwt>=2.6.0
pillow==10.1.0
requests==2.31.0
`;

export default function DependencyCheckerPage() {
  const [requirementsTxt, setRequirementsTxt] = useState(UPGRADED_SAMPLE);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BatchDependencyCheckResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);

    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage("Uploaded file exceeds the 100 KB size limit.");
      return;
    }
    if (!file.name.endsWith(".txt")) {
      setErrorMessage("Please upload a .txt requirements file.");
      return;
    }
    const text = await file.text();
    setRequirementsTxt(text);
  };

  const handleRunCheck = async () => {
    if (requirementsTxt.length > MAX_UPLOAD_BYTES) {
      setErrorMessage("Input exceeds 100 KB limit.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.checkAllDependencies(requirementsTxt);
      setResult(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to check dependencies.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Dependency Checker
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Plain Python PEP 440 comparison against{" "}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            requirements.txt
          </code>{" "}
          (max 100 KB). Returns MET, NOT MET, or CAN&apos;T TELL.
        </p>
      </div>

      <div className="border-b border-slate-200/70 pb-6 dark:border-white/10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="dep-req-textarea"
            className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <FileCode2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            requirements.txt Input
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900/[0.05] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-500/15 hover:text-blue-700 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:text-blue-300">
              <Upload className="h-3.5 w-3.5" />
              Upload .txt
              <input type="file" accept=".txt" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setRequirementsTxt(UPGRADED_SAMPLE)}
              className="rounded-lg bg-slate-900/[0.05] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-emerald-500/15 hover:text-emerald-700 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:text-emerald-300"
            >
              Upgraded sample
            </button>

            <button
              type="button"
              onClick={() => setRequirementsTxt(OUTDATED_SAMPLE)}
              className="rounded-lg bg-slate-900/[0.05] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-rose-500/15 hover:text-rose-700 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:text-rose-300"
            >
              Outdated sample
            </button>
          </div>
        </div>

        <textarea
          id="dep-req-textarea"
          rows={7}
          value={requirementsTxt}
          onChange={(e) => setRequirementsTxt(e.target.value)}
          placeholder="Paste requirements.txt contents here..."
          className="mb-4 w-full rounded-lg border border-slate-300/75 bg-white/70 p-3.5 font-mono text-xs text-slate-900 placeholder-slate-400 backdrop-blur-sm transition-colors focus:border-blue-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]"
        />

        <button
          type="button"
          disabled={loading || !requirementsTxt.trim()}
          onClick={handleRunCheck}
          className="lapse-shimmer-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:brightness-110 active:scale-95 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110 group-hover:translate-x-0.5" />
          {loading ? "Checking..." : "Check all dependency exceptions"}
        </button>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="grid gap-6 border-b border-slate-200/70 pb-5 sm:grid-cols-4 sm:divide-x sm:divide-slate-200/70 dark:border-white/10 dark:sm:divide-white/10">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Checked</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {result.checked_count}
              </div>
            </div>
            <div className="sm:pl-5">
              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">MET</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {result.met_count}
              </div>
            </div>
            <div className="sm:pl-5">
              <div className="text-xs font-medium text-rose-700 dark:text-rose-300">NOT MET</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-300">
                {result.not_met_count}
              </div>
            </div>
            <div className="sm:pl-5">
              <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
                CAN&apos;T TELL
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {result.cant_tell_count}
              </div>
            </div>
          </div>

          {result.results.length === 0 ? (
            <div className="py-4 text-sm text-slate-600 dark:text-slate-400">
              No dependency-version exceptions exist in this workspace yet. Load sample data or
              create a dependency exception first.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/10">
              {result.results.map((item, idx) => {
                const style =
                  item.verdict === "MET"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200"
                    : item.verdict === "NOT MET"
                    ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200"
                    : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200";
                const leftBar =
                  item.verdict === "MET"
                    ? "border-emerald-500"
                    : item.verdict === "NOT MET"
                    ? "border-rose-500"
                    : "border-amber-500";

                return (
                  <BlurFade key={`${item.exception_id ?? idx}`} delayMs={Math.min(idx * 40, 240)}>
                  <div className={`border-l-2 py-4 pl-3.5 transition-colors hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025] ${leftBar}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${style}`}
                        >
                          {item.verdict === "MET" && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {item.verdict === "NOT MET" && <XCircle className="h-3.5 w-3.5" />}
                          {item.verdict === "CAN'T TELL" && <HelpCircle className="h-3.5 w-3.5" />}
                          {item.verdict}
                        </span>
                        {item.system && (
                          <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                            {item.system}
                          </code>
                        )}
                        {item.exception_id && item.exception_title && (
                          <Link
                            href={`/exceptions/${encodeURIComponent(item.exception_id)}`}
                            className="text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-blue-600 dark:text-white dark:decoration-slate-600 dark:hover:text-blue-300"
                          >
                            {item.exception_title}
                          </Link>
                        )}
                      </div>

                      {item.found_line && (
                        <code className="rounded-md bg-slate-900/[0.05] px-2.5 py-0.5 font-mono text-xs text-slate-700 dark:bg-white/[0.06] dark:text-slate-300">
                          {item.found_line}
                        </code>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                      {item.explanation}
                    </p>
                  </div>
                  </BlurFade>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
