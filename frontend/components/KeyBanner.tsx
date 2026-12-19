"use client";

import { AlertTriangle } from "lucide-react";

interface KeyBannerProps {
  errorMessage?: string | null;
}

export function KeyBanner({ errorMessage }: KeyBannerProps) {
  if (!errorMessage) return null;

  return (
    <div className="mb-2 flex items-center gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
      <span>{errorMessage}</span>
    </div>
  );
}
