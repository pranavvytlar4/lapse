"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Clock,
  Database,
  Download,
  Flame,
  Layers,
  Plus,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { CategoryBadge, ExpiryBadge, SeverityBadge } from "@/components/Badges";
import { KeyBanner } from "@/components/KeyBanner";
import { RadialGauge } from "@/components/RadialGauge";
import { BlurFade, ShimmerLink, SpotlightCard, StatusPulse } from "@/components/SpotlightCard";
import {
  api,
  type ExceptionRecord,
  type RepeatFlag,
  type SampleLoadResponse,
  type WorkspaceAnalyticsResponse,
} from "@/lib/api";

const CATEGORY_TITLES: Record<string, string> = {
  disabled_security_check: "Disabled security checks",
  skipped_test: "Skipped tests",
  muted_alert: "Muted alerts",
  extra_access: "Extra access",
};

export default function DashboardPage() {
  const [exceptions, setExceptions] = useState<ExceptionRecord[]>([]);
  const [repeats, setRepeats] = useState<RepeatFlag[]>([]);
  const [analytics, setAnalytics] = useState<WorkspaceAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingSample, setLoadingSample] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sampleInfo, setSampleInfo] = useState<SampleLoadResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [excData, repData, anaData] = await Promise.all([
        api.listExceptions(),
        api.listRepeats(),
        api.getAnalytics(),
      ]);
      setExceptions(excData);
      setRepeats(repData);
      setAnalytics(anaData);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleLoadSample = async () => {
    setLoadingSample(true);
    setErrorMessage(null);
    try {
      const res = await api.loadSampleData();
      setSampleInfo(res);
      await refresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load sample data.");
    } finally {
      setLoadingSample(false);
    }
  };

  const handleExportAudit = async () => {
    setExporting(true);
    setErrorMessage(null);
    try {
      const res = await api.exportAuditReport();
      const blob = new Blob([res.markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lapse-audit-${res.workspace_id.slice(0, 12)}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to export audit report.");
    } finally {
      setExporting(false);
    }
  };

  const attentionQueue = useMemo(
    () =>
      exceptions
        .filter((e) => e.expiry_state === "expired" || e.expiry_state === "upcoming")
        .slice(0, 6),
    [exceptions]
  );

  const maxTrendTotal = useMemo(() => {
    if (!analytics?.monthly_trend.length) return 1;
    return Math.max(1, ...analytics.monthly_trend.map((m) => m.total));
  }, [analytics]);

  const hoveredPoint = useMemo(
    () => analytics?.monthly_trend.find((m) => m.month === hoveredMonth) || null,
    [analytics, hoveredMonth]
  );

  const hygieneScore = analytics?.hygiene_score ?? 100;
  const hygieneLabel =
    hygieneScore >= 80 ? "Healthy posture" : hygieneScore >= 55 ? "Needs review" : "High bypass debt";

  return (
    <div className="space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      {/* Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <StatusPulse tone="blue" label="Workspace Overview" />
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track temporary engineering exceptions, past outcomes, and repeated system patterns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exporting || exceptions.length === 0}
            onClick={handleExportAudit}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition-all hover:border-blue-400 hover:text-slate-950 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Exporting..." : "Export Audit (.md)"}
          </button>

          <button
            type="button"
            disabled={loadingSample}
            onClick={handleLoadSample}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300 bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 shadow-xs transition-all hover:bg-violet-100 disabled:opacity-50 dark:border-violet-500/40 dark:bg-violet-600/20 dark:text-violet-200 dark:hover:bg-violet-600/30"
          >
            <Database className="h-3.5 w-3.5" />
            {loadingSample ? "Loading sample data..." : "Load sample data"}
          </button>

          <ShimmerLink href="/exceptions/new" className="px-4 py-2 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Create Exception
          </ShimmerLink>
        </div>
      </div>

      {sampleInfo && (
        <div className="border-l-2 border-blue-500 bg-blue-500/[0.07] px-4 py-2.5 text-xs font-medium text-blue-900 dark:text-blue-100">
          {sampleInfo.message}
        </div>
      )}

      {/* Borderless KPI Strip */}
      <BlurFade delayMs={40}>
      <div className="grid gap-6 border-y border-slate-200/70 py-5 sm:grid-cols-2 lg:grid-cols-12 lg:divide-x lg:divide-slate-200/70 dark:border-white/10 dark:lg:divide-white/10">
        <div className="lg:col-span-3 lg:pr-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Hygiene Score
              </div>
              <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                <AnimatedCounter value={hygieneScore} suffix="/100" />
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {hygieneLabel}
              </div>
            </div>
            <RadialGauge score={hygieneScore} />
          </div>
        </div>

        <div className="lg:col-span-2 lg:px-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Exceptions</span>
            <Layers className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            <AnimatedCounter value={analytics?.total ?? 0} />
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Tracked in workspace</div>
        </div>

        <div className="lg:col-span-2 lg:px-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Expired</span>
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-rose-600 dark:text-rose-400">
            <AnimatedCounter value={analytics?.expired ?? 0} />
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Past due review</div>
        </div>

        <div className="lg:col-span-2 lg:px-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Upcoming (14d)</span>
            <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-amber-600 dark:text-amber-400">
            <AnimatedCounter value={analytics?.upcoming ?? 0} />
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Expiring soon</div>
        </div>

        <div className="lg:col-span-3 lg:pl-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Flame className="h-3.5 w-3.5 text-rose-500 dark:text-rose-300" />
                <span>Past Incidents</span>
              </div>
              <div className="mt-2.5 text-2xl font-bold text-rose-600 dark:text-rose-300">
                <AnimatedCounter value={analytics?.incidents ?? 0} />
              </div>
            </div>
            <div className="border-l border-slate-200/70 pl-3 dark:border-white/10">
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Repeat className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />
                <span>Repeated</span>
              </div>
              <div className="mt-2.5 text-2xl font-bold text-violet-700 dark:text-violet-300">
                <AnimatedCounter value={analytics?.repeated_system_count ?? 0} />
              </div>
            </div>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Outcome history &amp; churn</div>
        </div>
      </div>
      </BlurFade>

      {/* 12-Month Trend & Category Breakdown */}
      {analytics && analytics.total > 0 && (
        <BlurFade delayMs={100}>
        <div className="grid gap-6 lg:grid-cols-12">
          <SpotlightCard className="p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  12-Month Exception &amp; Incident Trend
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                {hoveredPoint ? (
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
                    {hoveredPoint.month}: {hoveredPoint.total} total • {hoveredPoint.incidents}{" "}
                    incident(s)
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Total
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Incidents
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="relative flex h-40 items-end gap-2 pt-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-7 top-4 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-slate-200/80 dark:border-slate-800/80" />
                <div className="border-t border-dashed border-slate-200/80 dark:border-slate-800/80" />
                <div className="border-t border-slate-200 dark:border-slate-800" />
              </div>

              {analytics.monthly_trend.map((pt, idx) => {
                const totalHeight = Math.max(8, Math.round((pt.total / maxTrendTotal) * 100));
                const incHeight =
                  pt.incidents > 0 ? Math.max(8, Math.round((pt.incidents / maxTrendTotal) * 100)) : 0;
                const isHovered = hoveredMonth === pt.month;
                return (
                  <div
                    key={pt.month}
                    onMouseEnter={() => setHoveredMonth(pt.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="relative z-10 flex flex-1 cursor-default flex-col items-center gap-1.5"
                  >
                    <div className="flex h-28 w-full items-end justify-center gap-1">
                      <div
                        title={`${pt.month}: ${pt.total} total`}
                        style={{
                          height: `${totalHeight}%`,
                          animationDelay: `${idx * 35}ms`,
                        }}
                        className={`lapse-bar-grow w-3 rounded-t-md transition-all duration-200 ${
                          isHovered
                            ? "scale-x-110 bg-blue-600 shadow-sm dark:bg-blue-400"
                            : "bg-blue-500/80 dark:bg-blue-500/75"
                        }`}
                      />
                      {incHeight > 0 && (
                        <div
                          title={`${pt.month}: ${pt.incidents} incident(s)`}
                          style={{
                            height: `${incHeight}%`,
                            animationDelay: `${idx * 35 + 60}ms`,
                          }}
                          className={`lapse-bar-grow w-2.5 rounded-t-md transition-all duration-200 ${
                            isHovered ? "scale-x-110 bg-rose-600 dark:bg-rose-400" : "bg-rose-500"
                          }`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-medium tabular-nums ${
                        isHovered
                          ? "text-blue-600 dark:text-blue-300"
                          : "text-slate-500"
                      }`}
                    >
                      {pt.month.slice(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 lg:col-span-5">
            <h2 className="mb-3.5 text-sm font-semibold text-slate-900 dark:text-white">
              Blast Radius by Category
            </h2>
            <div className="space-y-3">
              {Object.entries(analytics.by_category).map(([cat, stats], idx) => (
                <div
                  key={cat}
                  className="border-b border-slate-200/60 pb-3 text-xs last:border-b-0 last:pb-0 dark:border-white/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {CATEGORY_TITLES[cat] || cat}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {stats.total} total • {stats.open} open
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${
                            analytics.total ? Math.round((stats.total / analytics.total) * 100) : 0
                          }%`,
                          animationDelay: `${idx * 75}ms`,
                        }}
                        className="lapse-progress-fill h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-500"
                      />
                    </div>
                    <span className="ml-3 font-medium text-rose-600 dark:text-rose-300">
                      {stats.incidents} incident(s)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>
        </BlurFade>
      )}

      {/* Step 10: Repeated Exceptions on a System */}
      {repeats.length > 0 && (
        <BlurFade delayMs={160}>
        <section className="border-t border-slate-200/70 pt-6 dark:border-white/10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Repeated Exceptions Detected (Root Cause Suggested)
              </h2>
            </div>
            <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-200">
              {repeats.length} system(s) flagged
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {repeats.map((rep) => (
              <Link
                key={rep.system}
                href={`/exceptions?system=${encodeURIComponent(rep.system)}`}
                className="group border-l-2 border-violet-500/70 py-1 pl-3.5 transition-colors hover:border-violet-400 hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025]"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {rep.system}
                  </code>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    {rep.total_exceptions} exceptions • {rep.incident_count} incidents
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {rep.suggestion}
                </p>
              </Link>
            ))}
          </div>
        </section>
        </BlurFade>
      )}

      {/* Priority Renewal Queue */}
      <BlurFade delayMs={220}>
      <SpotlightCard className="border-t border-slate-200/70 px-1 pt-6 dark:border-white/10">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Needs Renewal Review
            </h2>
          </div>
          <Link
            href="/renewal"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Open Renewal Center
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading...</p>
        ) : attentionQueue.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {exceptions.length === 0
              ? 'No exceptions in this workspace yet. Click "Load sample data" or "Create Exception".'
              : "No expired or upcoming exceptions right now."}
          </p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {attentionQueue.map((exc) => (
              <Link
                key={exc.id}
                href={`/exceptions/${encodeURIComponent(exc.id)}`}
                className="group -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/50"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ExpiryBadge state={exc.expiry_state} />
                    <CategoryBadge category={exc.category} />
                    <SeverityBadge severity={exc.severity} />
                    <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                      {exc.system}
                    </code>
                  </div>
                  <div className="text-sm font-medium text-slate-900 transition-colors group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-300">
                    {exc.title}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-right text-xs text-slate-500 dark:text-slate-400">
                  <div>
                    <div className="font-medium text-slate-700 dark:text-slate-300">{exc.owner}</div>
                    <div>Due {exc.expires_at}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </SpotlightCard>
      </BlurFade>
    </div>
  );
}
