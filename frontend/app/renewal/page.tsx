"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, Repeat, ShieldAlert } from "lucide-react";
import { CategoryBadge, ExpiryBadge, SeverityBadge } from "@/components/Badges";
import { KeyBanner } from "@/components/KeyBanner";
import { MemoryCitations } from "@/components/MemoryCitations";
import { BlurFade } from "@/components/SpotlightCard";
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
    <div className="space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Renewal Center
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review expired, upcoming, and active exceptions. Toggle Memory ON/OFF and record human
            decisions directly.
          </p>
        </div>

        {/* Tactile Memory ON / OFF Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={memoryOn}
          onClick={() => setMemoryOn((prev) => !prev)}
          className={`inline-flex items-center gap-3 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-xs transition-all ${
            memoryOn
              ? "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/45 dark:bg-violet-600/20 dark:text-violet-100"
              : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              memoryOn ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"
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
        <div className="border-l-2 border-emerald-500 bg-emerald-500/[0.07] px-4 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {triageNotice}
        </div>
      )}

      {/* Tabs: Expired / Upcoming / Active */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200/70 pb-3 dark:border-white/10">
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
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === t.key
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-8 text-xs text-slate-500 dark:text-slate-400">
          Loading renewal queue...
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* List */}
          <div className="divide-y divide-slate-200/70 lg:col-span-5 dark:divide-white/10">
            {tabItems.length === 0 ? (
              <div className="py-6 text-xs text-slate-500 dark:text-slate-400">
                No {tab} exceptions in this workspace.
              </div>
            ) : (
              tabItems.map((exc, idx) => {
                const isSelected = exc.id === selectedId;
                return (
                  <BlurFade key={exc.id} delayMs={Math.min(idx * 30, 210)}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(exc.id)}
                    className={`w-full border-l-2 py-3.5 pl-3.5 pr-2 text-left transition-colors duration-150 ${
                      isSelected
                        ? "border-blue-500 bg-blue-500/[0.08]"
                        : "border-transparent hover:border-slate-300 hover:bg-slate-900/[0.025] dark:hover:border-white/20 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <ExpiryBadge state={exc.expiry_state} />
                      <CategoryBadge category={exc.category} />
                      <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                        {exc.system}
                      </code>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {exc.title}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{exc.owner}</span>
                      <span>Due {exc.expires_at}</span>
                    </div>
                  </button>
                  </BlurFade>
                );
              })
            )}
          </div>

          {/* Selected Advice & Quick Triage */}
          <div className="lg:col-span-7 lg:border-l lg:border-slate-200/70 lg:pl-6 dark:lg:border-white/10">
            {selectedExc ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={selectedExc.severity} />
                      {selectedExc.repeat_flag?.is_repeated && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300">
                          <Repeat className="h-3 w-3" />
                          Repeated on {selectedExc.system}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {selectedExc.title}
                    </h2>
                  </div>

                  <Link
                    href={`/exceptions/${encodeURIComponent(selectedExc.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-600/25 dark:text-blue-200"
                  >
                    Full Evidence View
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">{selectedExc.reason}</p>

                {/* Quick Human Triage Bar */}
                <div className="flex flex-wrap items-center gap-2 border-y border-slate-200/70 py-3 dark:border-white/10">
                  <input
                    id="renewal-reviewer"
                    aria-label="Reviewer name"
                    type="text"
                    value={reviewer}
                    onChange={(e) => setReviewer(e.target.value)}
                    placeholder="Reviewer name"
                    className="w-32 rounded-lg border border-slate-300/75 bg-white/70 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("resolved")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Restore safeguard
                  </button>
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("renewed")}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/25 disabled:opacity-50 dark:text-amber-200"
                  >
                    <Clock className="h-3 w-3" />
                    Renew +14d
                  </button>
                  <button
                    type="button"
                    disabled={triaging || !reviewer.trim()}
                    onClick={() => handleQuickTriage("incident")}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-200"
                  >
                    <ShieldAlert className="h-3 w-3" />
                    Log incident
                  </button>
                </div>

                {loadingAdvice || !advice ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Evaluating advice...
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-bold uppercase ${
                          advice.memory_on
                            ? "text-violet-700 dark:text-violet-300"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        Memory {advice.memory_on ? "ON" : "OFF"}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{advice.notice}</span>
                    </div>

                    <div className="border-l-2 border-blue-500 bg-blue-500/[0.07] px-3.5 py-2 text-xs font-semibold text-blue-900 dark:text-blue-100">
                      {advice.recommendation.replace(/_/g, " ").toUpperCase()} — {advice.headline}
                    </div>

                    <div>
                      <div className="mb-1 text-[11px] font-semibold uppercase text-blue-700 dark:text-blue-300">
                        Facts
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                        {advice.facts.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="mb-1 text-[11px] font-semibold uppercase text-violet-700 dark:text-violet-300">
                        Predictions
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                        {advice.predictions.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>

                    {advice.memory_on && (
                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                          Cited Stored Records ({advice.citations.length})
                        </div>
                        <MemoryCitations citations={advice.citations} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Select an exception on the left to inspect renewal advice.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
