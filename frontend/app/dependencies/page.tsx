"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, FileCode2, HelpCircle, Play, Upload, XCircle } from "lucide-react";
import { KeyBanner } from "@/components/KeyBanner";
import { BlurFade, SpotlightCard } from "@/components/SpotlightCard";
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
    <div className="space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Dependency Checker
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Plain Python PEP 440 comparison against{" "}
          <code className="rounded-md border border-line bg-bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            requirements.txt
          </code>{" "}
          (max 100 KB). Returns MET, NOT MET, or CAN&apos;T TELL.
        </p>
      </div>

      <SpotlightCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="dep-req-textarea"
            className="flex items-center gap-2 text-xs font-semibold text-ink"
          >
            <FileCode2 className="h-4 w-4 text-accent" />
            requirements.txt Input
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-line bg-bg-subtle px-3.5 py-1 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent">
              <Upload className="h-3.5 w-3.5" />
              Upload .txt
              <input type="file" accept=".txt" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setRequirementsTxt(UPGRADED_SAMPLE)}
              className="inline-flex min-h-[34px] items-center rounded-full border border-line bg-bg-elev px-3.5 py-1 text-xs font-medium text-ink-muted transition hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              Upgraded sample
            </button>

            <button
              type="button"
              onClick={() => setRequirementsTxt(OUTDATED_SAMPLE)}
              className="inline-flex min-h-[34px] items-center rounded-full border border-line bg-bg-elev px-3.5 py-1 text-xs font-medium text-ink-muted transition hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-300"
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
          className="mb-4 w-full rounded-xl border border-line bg-bg-subtle p-3.5 font-mono text-xs text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none"
        />

        <button
          type="button"
          disabled={loading || !requirementsTxt.trim()}
          onClick={handleRunCheck}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.985] disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {loading ? "Checking..." : "Check all dependency exceptions"}
        </button>
      </SpotlightCard>

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="studio-card rounded-2xl p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Checked
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {result.checked_count}
              </div>
            </div>
            <div className="studio-card rounded-2xl p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                MET
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-300">
                {result.met_count}
              </div>
            </div>
            <div className="studio-card rounded-2xl p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-300">
                NOT MET
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-rose-600 dark:text-rose-300">
                {result.not_met_count}
              </div>
            </div>
            <div className="studio-card rounded-2xl p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-300">
                CAN&apos;T TELL
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-amber-600 dark:text-amber-300">
                {result.cant_tell_count}
              </div>
            </div>
          </div>

          {result.results.length === 0 ? (
            <div className="studio-card rounded-2xl p-6 text-center text-sm text-ink-muted">
              No dependency-version exceptions exist in this workspace yet. Load sample data or
              create a dependency exception first.
            </div>
          ) : (
            <div className="space-y-3">
              {result.results.map((item, idx) => {
                const style =
                  item.verdict === "MET"
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                    : item.verdict === "NOT MET"
                    ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-200"
                    : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-200";

                return (
                  <BlurFade key={`${item.exception_id ?? idx}`} delayMs={Math.min(idx * 35, 210)}>
                    <div className="studio-card rounded-2xl p-4 transition-colors hover:border-line-strong">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
                          >
                            {item.verdict === "MET" && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {item.verdict === "NOT MET" && <XCircle className="h-3.5 w-3.5" />}
                            {item.verdict === "CAN'T TELL" && (
                              <HelpCircle className="h-3.5 w-3.5" />
                            )}
                            {item.verdict}
                          </span>
                          {item.system && (
                            <code className="rounded-full border border-line bg-bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                              {item.system}
                            </code>
                          )}
                          {item.exception_id && item.exception_title && (
                            <Link
                              href={`/exceptions/${encodeURIComponent(item.exception_id)}`}
                              className="text-sm font-semibold text-ink underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent"
                            >
                              {item.exception_title}
                            </Link>
                          )}
                        </div>

                        {item.found_line && (
                          <code className="rounded-full border border-line bg-bg-subtle px-2.5 py-0.5 font-mono text-xs text-ink">
                            {item.found_line}
                          </code>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-ink-muted">{item.explanation}</p>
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
