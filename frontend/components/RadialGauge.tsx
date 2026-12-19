"use client";

interface RadialGaugeProps {
  score: number;
}

export function RadialGauge({ score }: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeClass =
    clamped >= 80
      ? "stroke-emerald-500"
      : clamped >= 55
      ? "stroke-amber-500"
      : "stroke-rose-500";

  const textClass =
    clamped >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : clamped >= 55
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400";

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5.5"
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${strokeClass} transition-[stroke-dashoffset] duration-500 ease-out`}
        />
      </svg>
      <span className={`absolute text-sm font-bold tabular-nums ${textClass}`}>{clamped}</span>
    </div>
  );
}
