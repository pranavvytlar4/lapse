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
import { SpotlightCard } from "@/components/SpotlightCard";
import {
  api,
  type DependencyCheckResponse,
  type EvidenceComparisonResponse,
  type ExceptionRecord,
  type OutcomeType,
  type RecallResponse,
} from "@/lib/api";

const INPUT_CLASS =
  "w-full rounded-xl border border-line bg-bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none";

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

  const [reqText, setReqText] = useState(SAMPLE_REQ);
  const [depResult, setDepResult] = useState<DependencyCheckResponse | null>(null);
  const [checkingDep, setCheckingDep] = useState(false);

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
      <div className="studio-card rounded-2xl p-8 text-center text-xs text-ink-muted">
        Loading exception...
      </div>
    );
  }

  if (!exception) {
    return (
      <div className="space-y-4">
        <KeyBanner errorMessage={errorMessage} />
        <Link href="/exceptions" className="text-xs font-medium text-accent hover:brightness-110">
          ← Back to Exceptions
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/exceptions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Exceptions
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-line bg-bg-elev px-3.5 py-1 text-xs font-medium text-ink transition hover:border-line-strong hover:bg-bg-subtle"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedSummary ? "Copied summary" : "Copy review summary"}
          </button>
          <span className="hidden rounded-full border border-line bg-bg-subtle/70 px-3 py-1 text-[11px] font-medium text-ink-muted sm:inline-flex">
            LAPSE advises only — a person decides.
          </span>
        </div>
      </div>

      {exception.repeat_flag?.is_repeated && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-xs text-ink">
          <div className="flex items-center gap-2">
            <Repeat className="h-4 w-4 shrink-0 text-accent" />
            <span>{exception.repeat_flag.suggestion}</span>
          </div>
          <Link
            href={`/exceptions?system=${encodeURIComponent(exception.system)}`}
            className="font-semibold text-accent underline underline-offset-2"
          >
            View all on {exception.system}
          </Link>
        </div>
      )}

      {/* Header Card */}
      <SpotlightCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <ExpiryBadge state={exception.expiry_state} />
              <CategoryBadge category={exception.category} />
              <SeverityBadge severity={exception.severity} />
              <code className="rounded-full border border-line bg-bg-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted">
                {exception.system}
              </code>
              <MemoryStatusBadge status={exception.memory_status} />
              {exception.memory_status === "pending" && (
                <button
                  type="button"
                  disabled={retryingMemory}
                  onClick={handleRetryMemory}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 hover:bg-amber-500/25 dark:text-amber-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  {retryingMemory ? "Retrying..." : "Retry memory sync"}
                </button>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {exception.title}
            </h1>
            <p className="text-xs text-ink-muted">{exception.description}</p>
          </div>

          <div className="rounded-xl border border-line bg-bg-subtle/60 px-4 py-3 text-right text-xs text-ink-muted">
            <div>
              Owner: <strong className="font-medium text-ink">{exception.owner}</strong>
            </div>
            <div>Approved by: {exception.approved_by}</div>
            <div>
              Created {exception.created_at.slice(0, 10)} • Expires {exception.expires_at}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
          <div>
            <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Original Reason
            </div>
            <p className="text-sm text-ink">{exception.reason}</p>
            {exception.evidence_note && (
              <p className="mt-1.5 text-xs text-ink-muted">Evidence: {exception.evidence_note}</p>
            )}
          </div>

          <div className="sm:border-l sm:border-line sm:pl-5">
            <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Confirmed End Condition ({exception.condition.condition_type})
            </div>
            <p className="text-sm font-medium text-ink">{exception.end_condition}</p>
            <p className="mt-1.5 text-xs text-ink-muted">
              Verify: {exception.condition.verification_hint}
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Evidence View Card */}
      <SpotlightCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Evidence View: Advice Without vs With Memory
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Facts are separated from predictions, and every past claim cites a verified SQLite
              record.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex min-h-[34px] items-center rounded-full border border-line bg-bg-subtle px-4 py-1 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent"
          >
            Re-evaluate
          </button>
        </div>

        {evidence && <EvidenceComparison data={evidence} />}
      </SpotlightCard>

      {/* Asymmetric Bottom Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <SpotlightCard className="p-5">
            <div className="mb-3 border-b border-line pb-3">
              <h2 className="text-sm font-semibold text-ink">
                Similar Past Records (Local SQLite Memory)
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">{recall?.message}</p>
            </div>
            <MemoryCitations citations={recall?.citations || []} />
          </SpotlightCard>

          {exception.condition.condition_type === "dependency_version" && (
            <SpotlightCard className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <h2 className="text-sm font-semibold text-ink">
                  Dependency Check ({exception.condition.package_name}
                  {exception.condition.version_specifier})
                </h2>
                <Link
                  href="/dependencies"
                  className="text-xs font-medium text-accent hover:brightness-110"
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
                className="mb-3 w-full rounded-xl border border-line bg-bg-subtle p-3.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                disabled={checkingDep}
                onClick={handleCheckDep}
                className="inline-flex min-h-[38px] items-center rounded-full bg-accent px-5 py-1.5 text-xs font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50"
              >
                {checkingDep ? "Checking..." : "Check requirements.txt"}
              </button>

              {depResult && (
                <div
                  className={`mt-3 rounded-xl border p-3.5 text-xs ${
                    depResult.verdict === "MET"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                      : depResult.verdict === "NOT MET"
                      ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-200"
                      : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-200"
                  }`}
                >
                  <div className="font-semibold">Verdict: {depResult.verdict}</div>
                  <p className="mt-1">{depResult.explanation}</p>
                </div>
              )}
            </SpotlightCard>
          )}
        </div>

        <SpotlightCard className="p-5 lg:col-span-5">
          <div className="mb-3 border-b border-line pb-3">
            <h2 className="text-sm font-semibold text-ink">Record Decision / Outcome</h2>
          </div>

          <form onSubmit={handleOutcomeSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="outcome-type"
                className="mb-1 block text-xs font-medium text-ink-muted"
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
                className="mb-1 block text-xs font-medium text-ink-muted"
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
                className="mb-1 block text-xs font-medium text-ink-muted"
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
                className="mb-1 block text-xs font-medium text-ink-muted"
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
                  className="mb-1 block text-xs font-medium text-ink-muted"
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
                className="mb-1 block text-xs font-medium text-ink-muted"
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
              className="w-full min-h-[40px] rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition hover:brightness-110 disabled:opacity-50"
            >
              {submittingOutcome ? "Recording..." : "Record outcome"}
            </button>
          </form>

          {outcomeMsg && (
            <p className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-200">
              {outcomeMsg}
            </p>
          )}

          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Recorded Outcomes ({exception.outcomes.length})
            </h3>
            {exception.outcomes.length === 0 ? (
              <p className="text-xs text-ink-muted">No outcomes recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {exception.outcomes.map((oc) => (
                  <div
                    key={oc.id}
                    className="rounded-xl border border-line bg-bg-subtle/60 p-3 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-ink">
                        {oc.type} · {oc.decided_by}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {oc.created_at.slice(0, 10)}
                      </span>
                    </div>
                    <div className="font-medium text-accent">{oc.resolution}</div>
                    <p className="mt-0.5 text-ink-muted">{oc.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
