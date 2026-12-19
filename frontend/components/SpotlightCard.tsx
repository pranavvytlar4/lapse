"use client";

import Link from "next/link";
import { useRef, useState } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
}

export function SpotlightCard({
  children,
  className = "",
  spotlightColor,
  tilt = false,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number; rx: number; ry: number } | null>(
    null
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = tilt ? ((y / rect.height - 0.5) * -3.5) : 0;
    const ry = tilt ? ((x / rect.width - 0.5) * 3.5) : 0;
    setCoords({ x, y, rx, ry });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(null)}
      style={
        tilt && coords
          ? {
              transform: `perspective(900px) rotateX(${coords.rx.toFixed(2)}deg) rotateY(${coords.ry.toFixed(2)}deg)`,
            }
          : undefined
      }
      className={`group relative rounded-xl transition-[transform,background-color] duration-200 hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px overflow-hidden rounded-xl transition-opacity duration-300"
        style={{
          opacity: coords ? 1 : 0,
          background: coords
            ? `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${
                spotlightColor || "var(--lapse-spotlight)"
              }, transparent 65%)`
            : undefined,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function BorderBeam({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      <div className="absolute inset-x-0 top-0 h-px overflow-hidden bg-gradient-to-r from-transparent via-blue-500/20 to-transparent dark:via-blue-400/25">
        <div className="lapse-edge-beam h-full w-1/3 bg-gradient-to-r from-transparent via-blue-500 to-violet-500 opacity-90" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px overflow-hidden bg-gradient-to-r from-transparent via-violet-500/15 to-transparent dark:via-violet-400/20">
        <div className="lapse-edge-beam-reverse h-full w-1/4 bg-gradient-to-r from-transparent via-violet-500 to-blue-500 opacity-70" />
      </div>
    </div>
  );
}

export function BlurFade({
  children,
  delayMs = 0,
  className = "",
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className={`lapse-fade-in ${className}`}
    >
      {children}
    </div>
  );
}

export function ShimmerLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`lapse-shimmer-btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(37,99,235,0.65)] transition-all duration-150 hover:brightness-110 active:scale-[0.98] ${className}`}
    >
      {children}
    </Link>
  );
}

export function StatusPulse({
  tone = "blue",
  label,
}: {
  tone?: "blue" | "emerald" | "violet" | "amber";
  label: string;
}) {
  const colors = {
    blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
    emerald:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    violet:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300",
    amber:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  };
  const dotBg = {
    blue: "bg-blue-500",
    emerald: "bg-emerald-500",
    violet: "bg-violet-500",
    amber: "bg-amber-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${colors[tone]}`}
    >
      <span className="relative flex h-2 w-2">
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dotBg[tone]}`}
        />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dotBg[tone]}`} />
      </span>
      {label}
    </span>
  );
}
