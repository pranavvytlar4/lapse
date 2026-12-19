"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Plus, Repeat, RotateCcw, Search } from "lucide-react";
import {
  CategoryBadge,
  ExpiryBadge,
  MemoryStatusBadge,
  SeverityBadge,
} from "@/components/Badges";
import { KeyBanner } from "@/components/KeyBanner";
import { SelectMenu } from "@/components/SelectMenu";
import { BlurFade, ShimmerLink, SpotlightCard } from "@/components/SpotlightCard";
import { api, type ExceptionRecord } from "@/lib/api";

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
    <div className="space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Exceptions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Browse all stored temporary engineering exceptions, outcomes, and repeat patterns.
          </p>
        </div>

        <ShimmerLink href="/exceptions/new">
          <Plus className="h-3.5 w-3.5" />
          Create Exception
        </ShimmerLink>
      </div>

      {/* Filters Card */}
      <SpotlightCard className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
            <input
              id="exceptions-search"
              aria-label="Search exceptions"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exceptions..."
              className="h-10 w-full rounded-xl border border-line bg-bg pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted outline-none transition focus:border-accent"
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span>
            Showing <strong className="text-ink">{filtered.length}</strong> of{" "}
            <strong className="text-ink">{exceptions.length}</strong> exception(s)
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:brightness-110"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          )}
        </div>
      </SpotlightCard>

      {loading ? (
        <div className="studio-card rounded-2xl py-10 text-center text-xs text-ink-muted">
          Loading exceptions...
        </div>
      ) : filtered.length === 0 ? (
        <div className="studio-card rounded-2xl py-10 text-center text-sm text-ink-muted">
          No matching exceptions found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((exc, idx) => {
            const hadProblem = exc.outcomes.some((o) => o.caused_problem === true);
            return (
              <BlurFade key={exc.id} delayMs={Math.min(idx * 25, 210)}>
                <Link
                  href={`/exceptions/${encodeURIComponent(exc.id)}`}
                  className="studio-card group block rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <ExpiryBadge state={exc.expiry_state} />
                        <CategoryBadge category={exc.category} />
                        <SeverityBadge severity={exc.severity} />
                        <code className="rounded-full border border-line bg-bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                          {exc.system}
                        </code>
                        <MemoryStatusBadge status={exc.memory_status} />
                        {exc.repeat_flag?.is_repeated && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                            <Repeat className="h-3 w-3" />
                            Repeated ({exc.repeat_flag.total_exceptions})
                          </span>
                        )}
                        {hadProblem && (
                          <span className="rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                            Caused incident
                          </span>
                        )}
                      </div>
                      <h2 className="text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                        {exc.title}
                      </h2>
                      <p className="line-clamp-2 text-xs text-ink-muted">{exc.reason}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-right text-xs text-ink-muted">
                      <div>
                        <div className="font-medium text-ink">{exc.owner}</div>
                        <div className="mt-0.5">Due {exc.expires_at}</div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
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
        <div className="studio-card rounded-2xl py-10 text-center text-xs text-ink-muted">
          Loading exceptions...
        </div>
      }
    >
      <ExceptionsContent />
    </Suspense>
  );
}
