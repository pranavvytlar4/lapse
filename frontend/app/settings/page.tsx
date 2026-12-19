"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Moon, RefreshCw, Server, Sun } from "lucide-react";
import { SpotlightCard } from "@/components/SpotlightCard";
import { useTheme } from "@/components/ThemeProvider";
import { api, type SettingsTestResponse } from "@/lib/api";
import { getOrCreateWorkspaceId, resetWorkspaceId } from "@/lib/storage";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [workspaceId, setWorkspaceId] = useState("");
  const [status, setStatus] = useState<SettingsTestResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setChecking(true);
    setErrorMessage(null);
    try {
      const res = await api.testSettings();
      setStatus(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to check local system.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    setWorkspaceId(getOrCreateWorkspaceId());
    loadStatus();
  }, [loadStatus]);

  const handleResetWorkspace = async () => {
    const nextId = resetWorkspaceId();
    setWorkspaceId(nextId);
    await loadStatus();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            LAPSE runs 100% automatically using local Python reasoning and SQLite memory — no
            external API keys or manual setup required.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={loadStatus}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-accent px-5 py-1.5 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-50"
        >
          <Server className="h-3.5 w-3.5" />
          {checking ? "Checking..." : "Run health check"}
        </button>
      </div>

      {errorMessage && (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          {errorMessage}
        </div>
      )}

      <SpotlightCard className="p-5">
        <div className="border-b border-line pb-3">
          <h2 className="text-sm font-semibold text-ink">Appearance</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Choose between Light and Dark workspace themes. Saved automatically in this browser.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
              theme === "light"
                ? "border-accent/40 bg-accent/10"
                : "border-line bg-bg-subtle/60 hover:border-line-strong"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/15 text-amber-500">
                <Sun className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-ink">Light Theme</div>
                <div className="text-[11px] text-ink-muted">Crisp daylight studio</div>
              </div>
            </div>
            {theme === "light" && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-semibold text-accent-ink">
                Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
              theme === "dark"
                ? "border-accent/40 bg-accent/10"
                : "border-line bg-bg-subtle/60 hover:border-line-strong"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/15 text-accent">
                <Moon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-ink">Dark Theme</div>
                <div className="text-[11px] text-ink-muted">Midnight indigo &amp; cyan</div>
              </div>
            </div>
            {theme === "dark" && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-semibold text-accent-ink">
                Active
              </span>
            )}
          </button>
        </div>
      </SpotlightCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Local Python Engine</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {status?.local_engine_ok ? "Ready" : "Checking"}
            </span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
            {status?.local_engine_message ||
              "Deterministic reason structuring, renewal advice, and repeat detection."}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Local SQLite Memory</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {status?.local_memory_ok ? "Ready" : "Checking"}
            </span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
            {status?.local_memory_message ||
              "Local SQLite exception store and deterministic similarity recall."}
          </p>
        </SpotlightCard>
      </div>

      <SpotlightCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-ink">Workspace ID (Demo Separation)</div>
            <div className="mt-1 font-mono text-xs font-medium text-accent">
              {workspaceId || "Initializing..."}
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              Automatically created in your browser to separate demo records (
              {status?.exception_count ?? 0} exceptions stored).
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetWorkspace}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-bg-subtle px-4 py-1.5 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            New Workspace
          </button>
        </div>
      </SpotlightCard>
    </div>
  );
}
