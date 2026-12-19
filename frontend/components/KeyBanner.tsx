"use client";

import { AlertTriangle } from "lucide-react";

interface KeyBannerProps {
  errorMessage?: string | null;
}

export function KeyBanner({ errorMessage }: KeyBannerProps) {
  if (!errorMessage) return null;

  return (
    <div className="mb-6 flex items-center gap-2.5 border-l-2 border-rose-500 bg-rose-500/[0.07] px-4 py-2.5 text-sm text-rose-800 dark:text-rose-200">
      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
      <span>{errorMessage}</span>
    </div>
  );
}
