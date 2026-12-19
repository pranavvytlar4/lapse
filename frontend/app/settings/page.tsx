"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Moon, RefreshCw, Server, Sun } from "lucide-react";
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
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            LAPSE runs 100% automatically using local Python reasoning and SQLite memory — no
            external API keys or manual setup required.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={loadStatus}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 shadow-xs transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-500/40 dark:bg-blue-600/20 dark:text-blue-200 dark:hover:bg-blue-600/30"
        >
          <Server className="h-3.5 w-3.5" />
          {checking ? "Checking..." : "Run health check"}
        </button>
      </div>

      {errorMessage && (
        <div className="border-l-2 border-rose-500 bg-rose-500/[0.07] px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200">
          {errorMessage}
        </div>
      )}

      {/* Appearance Theme Selector */}
      <section className="border-t border-slate-200/70 pt-6 dark:border-white/10">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Choose between Light and Dark workspace themes. Saved automatically in this browser.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-between border-l-2 py-3 pl-3.5 pr-2 text-left transition-colors ${
              theme === "light"
                ? "border-blue-500 bg-blue-500/[0.07]"
                : "border-transparent hover:border-slate-300 hover:bg-slate-900/[0.025] dark:hover:border-white/20 dark:hover:bg-white/[0.03]"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
                <Sun className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Light Theme
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Architectural paper &amp; ink
                </div>
              </div>
            </div>
            {theme === "light" && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-between border-l-2 py-3 pl-3.5 pr-2 text-left transition-colors ${
              theme === "dark"
                ? "border-blue-500 bg-blue-500/[0.1]"
                : "border-transparent hover:border-slate-300 hover:bg-slate-900/[0.025] dark:hover:border-white/20 dark:hover:bg-white/[0.03]"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/15 text-blue-400">
                <Moon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Dark Theme
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Obsidian navy &amp; cobalt
                </div>
              </div>
            </div>
            {theme === "dark" && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                Active
              </span>
            )}
          </button>
        </div>
      </section>

      <div className="grid gap-6 border-t border-slate-200/70 pt-6 sm:grid-cols-2 dark:border-white/10">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Local Python Engine
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {status?.local_engine_ok ? "Ready" : "Checking"}
            </span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {status?.local_engine_message ||
              "Deterministic reason structuring, renewal advice, and repeat detection."}
          </p>
        </div>

        <div className="sm:border-l sm:border-slate-200/70 sm:pl-6 dark:sm:border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Local SQLite Memory
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {status?.local_memory_ok ? "Ready" : "Checking"}
            </span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {status?.local_memory_message ||
              "Local SQLite exception store and deterministic similarity recall."}
          </p>
        </div>
      </div>

      <section className="border-t border-slate-200/70 pt-6 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Workspace ID (Demo Separation)
            </div>
            <div className="mt-0.5 font-mono text-xs font-medium text-blue-700 dark:text-blue-300">
              {workspaceId || "Initializing..."}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Automatically created in your browser to separate demo records (
              {status?.exception_count ?? 0} exceptions stored).
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetWorkspace}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/[0.05] px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-500/15 hover:text-blue-700 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:text-blue-300"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            New Workspace
          </button>
        </div>
      </section>
    </div>
  );
}
