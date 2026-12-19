"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, mounted, setTheme } = useTheme();
  const isDark = !mounted || theme === "dark";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="relative inline-grid grid-cols-2 items-center rounded-full bg-slate-900/[0.06] p-0.5 backdrop-blur-sm dark:bg-white/[0.06]"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark
            ? "translate-x-full bg-blue-500/20"
            : "translate-x-0 bg-white shadow-xs"
        }`}
      />

      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={!isDark}
        aria-label="Switch to light theme"
        className={`group relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-200 ${
          !isDark
            ? "text-slate-900"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        }`}
      >
        <Sun className="h-3.5 w-3.5 text-amber-500 transition-transform duration-300 group-hover:rotate-45" />
        <span className="hidden sm:inline">Light</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={isDark}
        aria-label="Switch to dark theme"
        className={`group relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-200 ${
          isDark
            ? "text-white"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        }`}
      >
        <Moon className="h-3.5 w-3.5 text-blue-500 transition-transform duration-300 group-hover:-rotate-12 dark:text-blue-400" />
        <span className="hidden sm:inline">Dark</span>
      </button>
    </div>
  );
}
