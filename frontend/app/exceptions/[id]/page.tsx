"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Copy, RefreshCw, Repeat } from "lucide-react";
import {
  CategoryBadge,
  ExpiryBadge,
  MemoryStatusBadge,
  SeverityBadge,
} from "@/components/Badges";
import { EvidenceComparison } from "@/components/EvidenceComparison";
import { KeyBanner } from "@/components/KeyBanner";
import { MemoryCitations } from "@/components/MemoryCitations";
import { SelectMenu } from "@/components/SelectMenu";
import {
  api,
  type DependencyCheckResponse,
  type EvidenceComparisonResponse,
  type ExceptionRecord,
  type OutcomeType,
  type RecallResponse,
} from "@/lib/api";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300/75 bg-white/70 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 backdrop-blur-sm transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]";

const SAMPLE_REQ = `fastapi==0.115.6
cryptography==43.0.1
urllib3==2.2.3
pyjwt==2.9.0
pillow==10.3.0
`;

export default function ExceptionDetailPage() {
  const params = useParams<{ id: string }>();
  const exceptionId = decodeURIComponent(params.id);

  const [exception, setException] = useState<ExceptionRecord | null>(null);
  const [evidence, setEvidence] = useState<EvidenceComparisonResponse | null>(null);
  const [recall, setRecall] = useState<RecallResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryingMemory, setRetryingMemory] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Inline dependency check
  const [reqText, setReqText] = useState(SAMPLE_REQ);
  const [depResult, setDepResult] = useState<DependencyCheckResponse | null>(null);
  const [checkingDep, setCheckingDep] = useState(false);

  // Outcome form
  const [outcomeType, setOutcomeType] = useState<OutcomeType>("resolved");
  const [resolution, setResolution] = useState("Safeguard restored");
  const [decidedBy, setDecidedBy] = useState("");
  const [causedProblem, setCausedProblem] = useState<"no" | "yes" | "unknown">("no");
  const [notes, setNotes] = useState("");
  const [newReviewBy, setNewReviewBy] = useState("");
  const [submittingOutcome, setSubmittingOutcome] = useState(false);
  const [outcomeMsg, setOutcomeMsg] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [exc, ev, rec] = await Promise.all([
        api.getException(exceptionId),
        api.getEvidence(exceptionId),
        api.recallSimilar(exceptionId),
      ]);
      setException(exc);
      setEvidence(ev);
      setRecall(rec);
      setDecidedBy((prev) => prev || exc.owner);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load exception.");
    } finally {
      setLoading(false);
    }
  }, [exceptionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRetryMemory = async () => {
    setRetryingMemory(true);
    try {
      const updated = await api.retryMemory(exceptionId);
      setException(updated);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Memory retry failed.");
    } finally {
      setRetryingMemory(false);
    }
  };

  const handleCheckDep = async () => {
    setCheckingDep(true);
    try {
      const res = await api.checkDependencies(exceptionId, reqText);
      setDepResult(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Dependency check failed.");
    } finally {
      setCheckingDep(false);
    }
  };

  const handleOutcomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingOutcome(true);
    setOutcomeMsg(null);
    setErrorMessage(null);
    try {
      const prob = causedProblem === "yes" ? true : causedProblem === "no" ? false : null;
      await api.recordOutcome(exceptionId, {
        type: outcomeType,
        resolution: resolution.trim(),
        decided_by: decidedBy.trim(),
        notes: notes.trim(),
        caused_problem: prob,
        new_review_by: outcomeType === "renewed" && newReviewBy ? newReviewBy : null,
      });
      setNotes("");
      setOutcomeMsg("Outcome recorded to SQLite and synced to memory. Evidence view refreshed.");
      await loadAll();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to record outcome.");
    } finally {
      setSubmittingOutcome(false);
    }
  };

  const handleCopySummary = async () => {
    if (!exception || !evidence) return;
    const summary = [
      `[LAPSE] ${exception.title} (${exception.id})`,
      `System: ${exception.system} | Owner: ${exception.owner} | State: ${exception.expiry_state.toUpperCase()}`,
      `Reason: ${exception.reason}`,
      `End Condition: ${exception.end_condition}`,
      `Advice (Memory ON): ${evidence.with_memory.recommendation.toUpperCase()} — ${evidence.with_memory.headline}`,
      `Cited Records: ${evidence.with_memory.cited_ids.join(", ") || "None"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-xs text-slate-500 dark:text-slate-400">Loading exception...</div>
    );
  }

  if (!exception) {
    return (
      <div className="space-y-4">
        <KeyBanner errorMessage={errorMessage} />
        <Link
          href="/exceptions"
          className="text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
        >
          ← Back to Exceptions
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/exceptions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Exceptions
        </Link>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500/50"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedSummary ? "Copied summary" : "Copy review summary"}
          </button>
          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            LAPSE advises only — a person decides.
          </span>
        </div>
      </div>

      {/* Step 10 Repeat Warning */}
      {exception.repeat_flag?.is_repeated && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-violet-500 bg-violet-500/[0.07] px-4 py-2.5 text-xs text-violet-900 dark:text-violet-100">
          <div className="flex items-center gap-2">
            <Repeat className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
            <span>{exception.repeat_flag.suggestion}</span>
          </div>
          <Link
            href={`/exceptions?system=${encodeURIComponent(exception.system)}`}
            className="font-semibold text-violet-700 underline hover:text-violet-600 dark:text-violet-300 dark:hover:text-violet-200"
          >
            View all on {exception.system}
          </Link>
        </div>
      )}

      {/* Exception Header */}
      <section className="border-b border-slate-200/70 pb-6 dark:border-white/10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <ExpiryBadge state={exception.expiry_state} />
              <CategoryBadge category={exception.category} />
              <SeverityBadge severity={exception.severity} />
              <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                {exception.system}
              </code>
              <MemoryStatusBadge status={exception.memory_status} />
              {exception.memory_status === "pending" && (
                <button
                  type="button"
                  disabled={retryingMemory}
                  onClick={handleRetryMemory}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
                >
                  <RefreshCw className="h-3 w-3" />
                  {retryingMemory ? "Retrying..." : "Retry memory sync"}
                </button>
              )}
            </div>
            <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl dark:text-white">
              {exception.title}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">{exception.description}</p>
          </div>

          <div className="border-l-2 border-slate-200 pl-3.5 text-right text-xs text-slate-600 dark:border-white/15 dark:text-slate-400">
            <div>
              Owner:{" "}
              <strong className="font-medium text-slate-900 dark:text-slate-200">
                {exception.owner}
              </strong>
            </div>
            <div>Approved by: {exception.approved_by}</div>
            <div>
              Created {exception.created_at.slice(0, 10)} • Expires {exception.expires_at}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-t border-slate-200/70 pt-5 sm:grid-cols-2 dark:border-white/10">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Original Reason
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-200">{exception.reason}</p>
            {exception.evidence_note && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Evidence: {exception.evidence_note}
              </p>
            )}
          </div>

          <div className="sm:border-l sm:border-slate-200/70 sm:pl-6 dark:sm:border-white/10">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Confirmed End Condition ({exception.condition.condition_type})
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {exception.end_condition}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Verify: {exception.condition.verification_hint}
            </p>
          </div>
        </div>
      </section>

      {/* Step 8: Evidence View (With vs Without Memory) */}
      <section className="border-b border-slate-200/70 pb-6 dark:border-white/10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Evidence View: Advice Without vs With Memory
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Facts are separated from predictions, and every past claim cites a verified SQLite
              record.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="rounded-lg bg-slate-900/[0.05] px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-500/15 hover:text-blue-700 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:text-blue-300"
          >
            Re-evaluate
          </button>
        </div>

        {evidence && <EvidenceComparison data={evidence} />}
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Recall + Dependency Check */}
        <div className="space-y-6 lg:col-span-7">
          <div>
            <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
              Similar Past Records (Local SQLite Memory)
            </h2>
            <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">{recall?.message}</p>
            <MemoryCitations citations={recall?.citations || []} />
          </div>

          {exception.condition.condition_type === "dependency_version" && (
            <div className="border-t border-slate-200/70 pt-6 dark:border-white/10">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Dependency Check ({exception.condition.package_name}
                  {exception.condition.version_specifier})
                </h2>
                <Link
                  href="/dependencies"
                  className="text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Open full Dependency Checker →
                </Link>
              </div>

              <textarea
                id="inline-requirements"
                aria-label="requirements.txt snippet"
                rows={4}
                value={reqText}
                onChange={(e) => setReqText(e.target.value)}
                className="mb-3 w-full rounded-lg border border-slate-300/75 bg-white/70 p-3 font-mono text-xs text-slate-900 backdrop-blur-sm focus:border-blue-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-200 dark:focus:bg-white/[0.05]"
              />
              <button
                type="button"
                disabled={checkingDep}
                onClick={handleCheckDep}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {checkingDep ? "Checking..." : "Check requirements.txt"}
              </button>

              {depResult && (
                <div
                  className={`mt-3 border-l-2 p-3 text-xs ${
                    depResult.verdict === "MET"
                      ? "border-emerald-500 bg-emerald-500/[0.07] text-emerald-900 dark:text-emerald-200"
                      : depResult.verdict === "NOT MET"
                      ? "border-rose-500 bg-rose-500/[0.07] text-rose-900 dark:text-rose-200"
                      : "border-amber-500 bg-amber-500/[0.07] text-amber-900 dark:text-amber-200"
                  }`}
                >
                  <div className="font-bold">Verdict: {depResult.verdict}</div>
                  <p className="mt-1">{depResult.explanation}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Record Outcome & History */}
        <div className="space-y-6 lg:col-span-5 lg:border-l lg:border-slate-200/70 lg:pl-6 dark:lg:border-white/10">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
              Record Decision / Outcome
            </h2>

            <form onSubmit={handleOutcomeSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="outcome-type"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Outcome Type
                </label>
                <SelectMenu
                  id="outcome-type"
                  ariaLabel="Outcome Type"
                  value={outcomeType}
                  onChange={(val) => {
                    const v = val as OutcomeType;
                    setOutcomeType(v);
                    if (v === "incident") {
                      setCausedProblem("yes");
                      setResolution("Incident occurred while bypass active");
                    } else if (v === "resolved" || v === "harmless") {
                      setCausedProblem("no");
                      setResolution(v === "harmless" ? "Closed harmlessly" : "Safeguard restored");
                    } else {
                      setResolution("Renewed with updated deadline");
                    }
                  }}
                  options={[
                    { value: "resolved", label: "Resolved (safeguard restored)" },
                    { value: "harmless", label: "Closed harmlessly" },
                    { value: "renewed", label: "Renewed exception" },
                    { value: "incident", label: "Caused incident / problem" },
                  ]}
                />
              </div>

              <div>
                <label
                  htmlFor="outcome-resolution"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Resolution
                </label>
                <input
                  id="outcome-resolution"
                  required
                  type="text"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="outcome-decided-by"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Decided By
                </label>
                <input
                  id="outcome-decided-by"
                  required
                  type="text"
                  value={decidedBy}
                  onChange={(e) => setDecidedBy(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="outcome-caused-problem"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Caused a problem?
                </label>
                <SelectMenu
                  id="outcome-caused-problem"
                  ariaLabel="Caused a problem?"
                  value={causedProblem}
                  onChange={(val) => setCausedProblem(val as "no" | "yes" | "unknown")}
                  options={[
                    { value: "no", label: "No — harmless" },
                    { value: "yes", label: "Yes — caused incident" },
                    { value: "unknown", label: "Not yet known" },
                  ]}
                />
              </div>

              {outcomeType === "renewed" && (
                <div>
                  <label
                    htmlFor="outcome-new-review-by"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    New Expiry / Review Date
                  </label>
                  <input
                    id="outcome-new-review-by"
                    type="date"
                    value={newReviewBy}
                    onChange={(e) => setNewReviewBy(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="outcome-notes"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Notes (stored so later advice learns)
                </label>
                <textarea
                  id="outcome-notes"
                  required
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe what happened..."
                  className={INPUT_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={submittingOutcome || !decidedBy.trim() || notes.trim().length < 3}
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {submittingOutcome ? "Recording..." : "Record outcome"}
              </button>
            </form>

            {outcomeMsg && (
              <p className="mt-3 border-l-2 border-emerald-500 bg-emerald-500/[0.07] p-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                {outcomeMsg}
              </p>
            )}
          </div>

          <div className="border-t border-slate-200/70 pt-5 dark:border-white/10">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recorded Outcomes ({exception.outcomes.length})
            </h3>
            {exception.outcomes.length === 0 ? (
              <p className="text-xs text-slate-500">No outcomes recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {exception.outcomes.map((oc) => (
                  <div key={oc.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-slate-800 dark:text-slate-200">
                        {oc.type} · {oc.decided_by}
                      </span>
                      <span className="text-slate-500">{oc.created_at.slice(0, 10)}</span>
                    </div>
                    <div className="font-medium text-blue-700 dark:text-blue-300">
                      {oc.resolution}
                    </div>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">{oc.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
