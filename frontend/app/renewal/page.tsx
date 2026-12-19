"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ExternalLink, Repeat, ShieldAlert } from "lucide-react";
import { CategoryBadge, ExpiryBadge, SeverityBadge } from "@/components/Badges";
import { KeyBanner } from "@/components/KeyBanner";
import { MemoryCitations } from "@/components/MemoryCitations";
import { BlurFade, SpotlightCard } from "@/components/SpotlightCard";
import { api, type AdviceResult, type ExceptionRecord, type ExpiryState } from "@/lib/api";

export default function RenewalCenterPage() {
  const [exceptions, setExceptions] = useState<ExceptionRecord[]>([]);
  const [tab, setTab] = useState<ExpiryState>("expired");
  const [memoryOn, setMemoryOn] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [advice, setAdvice] = useState<AdviceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [triaging, setTriaging] = useState(false);
  const [reviewer, setReviewer] = useState("oncall.lead");
  const [triageNotice, setTriageNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadExceptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listExceptions();
      setExceptions(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load Renewal Center.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExceptions();
  }, [loadExceptions]);

  const tabItems = useMemo(
    () => exceptions.filter((e) => e.expiry_state === tab),
    [exceptions, tab]
  );

  useEffect(() => {
    if (tabItems.length > 0 && (!selectedId || !tabItems.some((i) => i.id === selectedId))) {
      setSelectedId(tabItems[0].id);
    } else if (tabItems.length === 0) {
      setSelectedId(null);
      setAdvice(null);
    }
  }, [tabItems, selectedId]);

  const evaluateSelected = useCallback(async (id: string, useMem: boolean) => {
    setLoadingAdvice(true);
    try {
      const res = await api.getAdvice(id, useMem);
      setAdvice(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to evaluate renewal.");
    } finally {
      setLoadingAdvice(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      evaluateSelected(selectedId, memoryOn);
    }
  }, [selectedId, memoryOn, evaluateSelected]);

  const handleQuickTriage = async (action: "resolved" | "renewed" | "incident") => {
    if (!selectedId || !reviewer.trim()) return;
    setTriaging(true);
    setTriageNotice(null);
    setErrorMessage(null);
    try {
      const plus14 = new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10);
      await api.recordOutcome(selectedId, {
        type: action,
        resolution:
          action === "resolved"
            ? "Safeguard restored from Renewal Center"
            : action === "renewed"
            ? `Renewed for 14 days until ${plus14}`
            : "Incident reported during renewal review",
        decided_by: reviewer.trim(),
        notes:
          action === "resolved"
            ? "Human reviewer verified end condition and restored safeguard."
            : action === "renewed"
            ? `Human reviewer extended exception deadline to ${plus14}.`
            : "Human reviewer flagged an incident caused while this bypass remained active.",
        caused_problem: action === "incident" ? true : action === "resolved" ? false : null,
        new_review_by: action === "renewed" ? plus14 : null,
        new_expires_at: action === "renewed" ? plus14 : null,
      });
      setTriageNotice(`Recorded '${action}' decision in SQLite and memory.`);
      await loadExceptions();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to record decision.");
    } finally {
      setTriaging(false);
    }
  };

  const counts = useMemo(
    () => ({
      expired: exceptions.filter((e) => e.expiry_state === "expired").length,
      upcoming: exceptions.filter((e) => e.expiry_state === "upcoming").length,
      active: exceptions.filter((e) => e.expiry_state === "active").length,
    }),
    [exceptions]
  );

  const selectedExc = exceptions.find((e) => e.id === selectedId) || null;

  return (
    <div className="space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Renewal Center
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review expired, upcoming, and active exceptions. Toggle Memory ON/OFF and record human
            decisions directly.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={memoryOn}
          onClick={() => setMemoryOn((prev) => !prev)}
          className={`inline-flex min-h-[38px] items-center gap-3 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
            memoryOn
              ? "border-accent/40 bg-accent/12 text-accent"
              : "border-line bg-bg-elev text-ink-muted hover:text-ink"
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              memoryOn ? "bg-accent" : "bg-line-strong"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                memoryOn ? "translate-x-4.5" : "translate-x-1"
              }`}
            />
          </span>
          <span>Memory {memoryOn ? "ON" : "OFF"}</span>
        </button>
      </div>

      {triageNotice && (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-200">
          {triageNotice}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "expired", label: `Expired (${counts.expired})` },
            { key: "upcoming", label: `Upcoming (${counts.upcoming})` },
            { key: "active", label: `Active (${counts.active})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`inline-flex min-h-[36px] items-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === t.key
                ? "border-transparent bg-accent text-accent-ink shadow-[0_8px_20px_-8px_var(--glow)]"
                : "border-line bg-bg-elev text-ink-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="studio-card rounded-2xl py-10 text-center text-xs text-ink-muted">
          Loading renewal queue...
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <SpotlightCard className="p-3 lg:col-span-5">
            <div className="space-y-1.5">
              {tabItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-ink-muted">
                  No {tab} exceptions in this workspace.
                </div>
              ) : (
                tabItems.map((exc, idx) => {
                  const isSelected = exc.id === selectedId;
                  return (
                    <BlurFade key={exc.id} delayMs={Math.min(idx * 25, 180)}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(exc.id)}
                        className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                          isSelected
                            ? "border-accent/40 bg-accent/10"
                            : "border-transparent hover:border-line hover:bg-bg-subtle/70"
                        }`}
                      >
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          <ExpiryBadge state={exc.expiry_state} />
                          <CategoryBadge category={exc.category} />
                          <code className="rounded-full border border-line bg-bg-elev px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                            {exc.system}
                          </code>
                        </div>
                        <div className="text-sm font-semibold text-ink">{exc.title}</div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
                          <span>{exc.owner}</span>
                          <span>Due {exc.expires_at}</span>
                        </div>
                      </button>
                    </BlurFade>
                  );
                })
              )}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 lg:col-span-7">
            {selectedExc ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={selectedExc.severity} />
                      {selectedExc.repeat_flag?.is_repeated && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
                          <Repeat className="h-3 w-3" />
                          Repeated on {selectedExc.system}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-ink">{selectedExc.title}</h2>
                  </div>

                  <Link
                    href={`/exceptions/${encodeURIComponent(selectedExc.id)}`}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-line bg-bg-subtle px-3.5 py-1 text-xs font-semibold text-ink transition hover:border-accent/40 hover:text-accent"
                  >
                    Full Evidence View
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                <p className="text-xs leading-relaxed text-ink-muted">{selectedExc.reason}</p>

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg-subtle/60 p-3">
                  <input
                    id="renewal-reviewer"
                    aria-label="Reviewer name"
                    type="text"
                    value={reviewer}
                    onChange={(e) => setReviewer(e.target.value)}
                    placeholder="Reviewer name"
                    className="h-9 w-36 rounded-xl border border-line bg-bg px-3 text-xs text-ink outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("resolved")}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Restore safeguard
                  </button>
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("renewed")}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-700 transition hover:bg-amber-500/25 disabled:opacity-50 dark:text-amber-200"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Renew +14d
                  </button>
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("incident")}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-3.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-200"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Log incident
                  </button>
                </div>

                {loadingAdvice || !advice ? (
                  <p className="text-xs text-ink-muted">Evaluating advice...</p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold uppercase ${
                          advice.memory_on ? "text-accent" : "text-ink-muted"
                        }`}
                      >
                        Memory {advice.memory_on ? "ON" : "OFF"}
                      </span>
                      <span className="text-ink-muted">{advice.notice}</span>
                    </div>

                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                        advice.recommendation === "escalate_root_cause"
                          ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-200"
                          : advice.recommendation === "restore_safeguard"
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                          : "border-accent/25 bg-accent/10 text-ink"
                      }`}
                    >
                      {advice.recommendation.replace(/_/g, " ").toUpperCase()} — {advice.headline}
                    </div>

                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-2">
                        Facts
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-ink/90">
                        {advice.facts.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                        Predictions
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-ink/90">
                        {advice.predictions.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>

                    {advice.memory_on && (
                      <div>
                        <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          Cited Stored Records ({advice.citations.length})
                        </div>
                        <MemoryCitations citations={advice.citations} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-ink-muted">
                Select an exception on the left to inspect renewal advice.
              </div>
            )}
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
