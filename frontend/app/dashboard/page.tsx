"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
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
    <div className="space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      {/* Hero Workspace Banner Card (Benchroom style) */}
      <SpotlightCard className="p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-80 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--accent) 60%, transparent), color-mix(in oklab, var(--accent-2) 30%, transparent) 55%, transparent 75%)",
          }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPulse tone="blue" label="Workspace Overview" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-subtle/70 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                <ShieldCheck className="h-3 w-3 text-emerald-500" />
                {hygieneLabel}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Dashboard
            </h1>
            <p className="max-w-xl text-sm text-ink-muted">
              Track temporary engineering exceptions, past outcomes, and repeated system patterns
              from one studio.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <ShimmerLink href="/exceptions/new">
                <Plus className="h-3.5 w-3.5" />
                Create Exception
              </ShimmerLink>
              <button
                type="button"
                disabled={loadingSample}
                onClick={handleLoadSample}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-line bg-bg-elev px-4 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong hover:bg-bg-subtle disabled:opacity-50"
              >
                <Database className="h-3.5 w-3.5 text-accent" />
                {loadingSample ? "Loading sample data..." : "Load sample data"}
              </button>
              <button
                type="button"
                disabled={exporting || exceptions.length === 0}
                onClick={handleExportAudit}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-line px-4 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Exporting..." : "Export Audit (.md)"}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-line bg-bg-subtle/60 px-5 py-4">
            <RadialGauge score={hygieneScore} />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Hygiene Score
              </div>
              <div className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
                <AnimatedCounter value={hygieneScore} suffix="/100" />
              </div>
              <div className="text-[11px] text-ink-muted">
                {analytics?.repeated_system_count ?? 0} repeated system(s)
              </div>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {sampleInfo && (
        <div className="rounded-2xl border border-accent/25 bg-accent/10 px-4 py-3 text-xs font-medium text-ink">
          {sampleInfo.message}
        </div>
      )}

      {/* 4-Up Interactive KPI Cards (exact Benchroom pattern) */}
      <BlurFade delayMs={40}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/exceptions"
            className="studio-card group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/15 text-indigo-500 dark:text-indigo-400">
                <Layers className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <div className="mt-4 text-3xl font-semibold tracking-tight text-ink">
              <AnimatedCounter value={analytics?.total ?? 0} />
            </div>
            <div className="mt-1 text-xs text-ink-muted">Total Exceptions</div>
          </Link>

          <Link
            href="/renewal"
            className="studio-card group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/15 text-rose-500 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <div className="mt-4 text-3xl font-semibold tracking-tight text-ink">
              <AnimatedCounter value={analytics?.expired ?? 0} />
            </div>
            <div className="mt-1 text-xs text-ink-muted">Expired Reviews</div>
          </Link>

          <Link
            href="/renewal"
            className="studio-card group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                <Clock className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <div className="mt-4 text-3xl font-semibold tracking-tight text-ink">
              <AnimatedCounter value={analytics?.upcoming ?? 0} />
            </div>
            <div className="mt-1 text-xs text-ink-muted">Upcoming (14d)</div>
          </Link>

          <Link
            href="/exceptions"
            className="studio-card group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Flame className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <div className="mt-4 text-3xl font-semibold tracking-tight text-ink">
              <AnimatedCounter value={analytics?.incidents ?? 0} />
            </div>
            <div className="mt-1 text-xs text-ink-muted">Past Incidents</div>
          </Link>
        </div>
      </BlurFade>

      {/* Asymmetric Panel Grid: 7 + 5 */}
      {analytics && analytics.total > 0 && (
        <BlurFade delayMs={100}>
          <div className="grid gap-5 lg:grid-cols-12">
            <SpotlightCard className="p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-accent" />
                  <h2 className="text-sm font-semibold text-ink">
                    12-Month Exception &amp; Incident Trend
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                  {hoveredPoint ? (
                    <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 font-medium text-accent">
                      {hoveredPoint.month}: {hoveredPoint.total} total • {hoveredPoint.incidents}{" "}
                      incident(s)
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Total
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-accent-2" /> Incidents
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="relative mt-4 flex h-44 items-end gap-2 pt-4">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-7 top-4 flex flex-col justify-between"
                >
                  <div className="border-t border-dashed border-line" />
                  <div className="border-t border-dashed border-line" />
                  <div className="border-t border-line" />
                </div>

                {analytics.monthly_trend.map((pt, idx) => {
                  const totalHeight = Math.max(8, Math.round((pt.total / maxTrendTotal) * 100));
                  const incHeight =
                    pt.incidents > 0
                      ? Math.max(8, Math.round((pt.incidents / maxTrendTotal) * 100))
                      : 0;
                  const isHovered = hoveredMonth === pt.month;
                  return (
                    <div
                      key={pt.month}
                      onMouseEnter={() => setHoveredMonth(pt.month)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="relative z-10 flex flex-1 cursor-default flex-col items-center gap-1.5"
                    >
                      <div className="flex h-32 w-full items-end justify-center gap-1">
                        <div
                          title={`${pt.month}: ${pt.total} total`}
                          style={{ height: `${totalHeight}%`, animationDelay: `${idx * 35}ms` }}
                          className={`lapse-bar-grow w-3 rounded-t-md bg-accent transition-all duration-200 ${
                            isHovered ? "scale-x-110 brightness-110" : "opacity-85"
                          }`}
                        />
                        {incHeight > 0 && (
                          <div
                            title={`${pt.month}: ${pt.incidents} incident(s)`}
                            style={{
                              height: `${incHeight}%`,
                              animationDelay: `${idx * 35 + 60}ms`,
                            }}
                            className={`lapse-bar-grow w-2.5 rounded-t-md bg-accent-2 transition-all duration-200 ${
                              isHovered ? "scale-x-110 brightness-110" : "opacity-90"
                            }`}
                          />
                        )}
                      </div>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isHovered ? "font-semibold text-accent" : "text-ink-muted"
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
              <div className="flex items-center justify-between border-b border-line pb-3.5">
                <h2 className="text-sm font-semibold text-ink">Blast Radius by Category</h2>
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Share
                </span>
              </div>
              <div className="mt-4 space-y-3.5">
                {Object.entries(analytics.by_category).map(([cat, stats], idx) => (
                  <div
                    key={cat}
                    className="border-b border-line pb-3 text-xs last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-ink">
                        {CATEGORY_TITLES[cat] || cat}
                      </span>
                      <span className="text-ink-muted">
                        {stats.total} total • {stats.open} open
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg-subtle">
                        <div
                          style={{
                            width: `${
                              analytics.total ? Math.round((stats.total / analytics.total) * 100) : 0
                            }%`,
                            animationDelay: `${idx * 75}ms`,
                          }}
                          className="lapse-progress-fill h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all duration-500"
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

      {/* Repeated Exceptions Panel */}
      {repeats.length > 0 && (
        <BlurFade delayMs={160}>
          <SpotlightCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-accent" />
                <h2 className="text-sm font-semibold text-ink">
                  Repeated Exceptions Detected (Root Cause Suggested)
                </h2>
              </div>
              <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
                {repeats.length} system(s) flagged
              </span>
            </div>

            <div className="mt-4 grid gap-3.5 md:grid-cols-3">
              {repeats.map((rep) => (
                <Link
                  key={rep.system}
                  href={`/exceptions?system=${encodeURIComponent(rep.system)}`}
                  className="group rounded-xl border border-line bg-bg-subtle/60 p-4 transition-all hover:border-accent/40 hover:bg-bg-subtle"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="font-mono text-xs font-semibold text-accent">
                      {rep.system}
                    </code>
                    <span className="rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                      {rep.total_exceptions} exc • {rep.incident_count} inc
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{rep.suggestion}</p>
                </Link>
              ))}
            </div>
          </SpotlightCard>
        </BlurFade>
      )}

      {/* Priority Renewal Queue */}
      <BlurFade delayMs={220}>
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between gap-2 border-b border-line pb-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-ink">Needs Renewal Review</h2>
            </div>
            <Link
              href="/renewal"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              Open Renewal Center
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="py-6 text-center text-xs text-ink-muted">Loading...</p>
          ) : attentionQueue.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-ink">No renewals awaiting review</p>
              <p className="mt-1 text-xs text-ink-muted">
                {exceptions.length === 0
                  ? 'Click "Load sample data" or "Create Exception" to populate this workspace.'
                  : "All tracked exceptions are currently within safe review windows."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {attentionQueue.map((exc) => (
                <Link
                  key={exc.id}
                  href={`/exceptions/${encodeURIComponent(exc.id)}`}
                  className="group flex flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-bg-subtle/70"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ExpiryBadge state={exc.expiry_state} />
                      <CategoryBadge category={exc.category} />
                      <SeverityBadge severity={exc.severity} />
                      <code className="rounded-full border border-line bg-bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                        {exc.system}
                      </code>
                    </div>
                    <div className="text-sm font-medium text-ink transition-colors group-hover:text-accent">
                      {exc.title}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right text-xs text-ink-muted">
                    <div>
                      <div className="font-medium text-ink">{exc.owner}</div>
                      <div>Due {exc.expires_at}</div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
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
