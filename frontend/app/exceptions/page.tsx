"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Plus, Repeat, RotateCcw, Search } from "lucide-react";
import {
  CategoryBadge,
  ExpiryBadge,
  MemoryStatusBadge,
  SeverityBadge,
} from "@/components/Badges";
import { KeyBanner } from "@/components/KeyBanner";
import { SelectMenu } from "@/components/SelectMenu";
import { SpotlightCard, BlurFade, ShimmerLink } from "@/components/SpotlightCard";
import { api, type ExceptionRecord } from "@/lib/api";

const FILTER_INPUT_CLASS =
  "rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700/90 dark:bg-[#070b14] dark:text-slate-200 dark:focus:bg-[#070b14]";

const LEFT_ACCENT: Record<string, string> = {
  expired: "border-l-4 border-l-rose-500",
  upcoming: "border-l-4 border-l-amber-500",
  active: "border-l-4 border-l-blue-500",
  resolved: "border-l-4 border-l-emerald-500",
};

function ExceptionsContent() {
  const searchParams = useSearchParams();
  const initialSystem = searchParams.get("system") || "";
  const initialCategory = searchParams.get("category") || "all";

  const [exceptions, setExceptions] = useState<ExceptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [systemFilter, setSystemFilter] = useState(initialSystem);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listExceptions();
      setExceptions(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load exceptions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const systems = useMemo(() => {
    return Array.from(new Set(exceptions.map((e) => e.system))).sort();
  }, [exceptions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exceptions.filter((e) => {
      if (expiryFilter !== "all" && e.expiry_state !== expiryFilter) return false;
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (systemFilter && e.system !== systemFilter) return false;
      if (q) {
        const hay = `${e.title} ${e.system} ${e.owner} ${e.reason} ${e.end_condition}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exceptions, search, expiryFilter, categoryFilter, systemFilter]);

  const hasActiveFilter =
    Boolean(search) || expiryFilter !== "all" || categoryFilter !== "all" || Boolean(systemFilter);

  const resetFilters = () => {
    setSearch("");
    setExpiryFilter("all");
    setCategoryFilter("all");
    setSystemFilter("");
  };

  return (
    <div className="space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Exceptions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse all stored temporary engineering exceptions, outcomes, and repeat patterns.
          </p>
        </div>

        <ShimmerLink href="/exceptions/new" className="group px-4 py-2 text-xs active:scale-95">
          <Plus className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" />
          Create Exception
        </ShimmerLink>
      </div>

      {/* Filters */}
      <div className="border-b border-slate-200/70 pb-4 dark:border-white/10">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="exceptions-search"
              aria-label="Search exceptions"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exceptions..."
              className="w-full rounded-lg border border-slate-300/75 bg-white/70 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 backdrop-blur-sm transition-colors focus:border-blue-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]"
            />
          </div>

          <SelectMenu
            id="exceptions-state-filter"
            ariaLabel="Filter by state"
            size="sm"
            value={expiryFilter}
            onChange={setExpiryFilter}
            options={[
              { value: "all", label: "All states" },
              { value: "expired", label: "Expired" },
              { value: "upcoming", label: "Upcoming (14d)" },
              { value: "active", label: "Active" },
              { value: "resolved", label: "Resolved" },
            ]}
          />

          <SelectMenu
            id="exceptions-category-filter"
            ariaLabel="Filter by category"
            size="sm"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: "all", label: "All categories" },
              { value: "disabled_security_check", label: "Disabled security check" },
              { value: "skipped_test", label: "Skipped test" },
              { value: "muted_alert", label: "Muted alert" },
              { value: "extra_access", label: "Extra access" },
            ]}
          />

          <SelectMenu
            id="exceptions-system-filter"
            ariaLabel="Filter by system"
            size="sm"
            value={systemFilter}
            onChange={setSystemFilter}
            options={[
              { value: "", label: "All systems" },
              ...systems.map((sys) => ({ value: sys, label: sys })),
            ]}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-800 dark:text-slate-200">{filtered.length}</strong>{" "}
            of <strong className="text-slate-800 dark:text-slate-200">{exceptions.length}</strong>{" "}
            exception(s)
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading exceptions...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
          No matching exceptions found.
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 dark:divide-white/10">
          {filtered.map((exc, idx) => {
            const hadProblem = exc.outcomes.some((o) => o.caused_problem === true);
            return (
              <BlurFade key={exc.id} delayMs={Math.min(idx * 30, 240)}>
              <Link
                href={`/exceptions/${encodeURIComponent(exc.id)}`}
                className={`group block py-4 pl-3 pr-2 transition-colors duration-150 hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03] ${
                  LEFT_ACCENT[exc.expiry_state] || ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ExpiryBadge state={exc.expiry_state} />
                      <CategoryBadge category={exc.category} />
                      <SeverityBadge severity={exc.severity} />
                      <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                        {exc.system}
                      </code>
                      <MemoryStatusBadge status={exc.memory_status} />
                      {exc.repeat_flag?.is_repeated && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300">
                          <Repeat className="h-3 w-3" />
                          Repeated ({exc.repeat_flag.total_exceptions})
                        </span>
                      )}
                      {hadProblem && (
                        <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
                          Caused incident
                        </span>
                      )}
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-300">
                      {exc.title}
                    </h2>
                    <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                      {exc.reason}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-right text-xs text-slate-500 dark:text-slate-400">
                    <div>
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {exc.owner}
                      </div>
                      <div className="mt-0.5">Due {exc.expires_at}</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-blue-500" />
                  </div>
                </div>
              </Link>
              </BlurFade>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ExceptionsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading exceptions...
        </div>
      }
    >
      <ExceptionsContent />
    </Suspense>
  );
}
