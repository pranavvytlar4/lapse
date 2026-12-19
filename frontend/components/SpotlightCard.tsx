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
    const rx = tilt ? (y / rect.height - 0.5) * -3.5 : 0;
    const ry = tilt ? (x / rect.width - 0.5) * 3.5 : 0;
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
      className={`studio-card group relative overflow-hidden rounded-2xl transition-[transform,border-color] duration-300 hover:border-line-strong ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px overflow-hidden rounded-2xl transition-opacity duration-300"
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
      <div className="absolute inset-x-0 top-0 h-px overflow-hidden bg-gradient-to-r from-transparent via-accent/25 to-transparent">
        <div className="lapse-edge-beam h-full w-1/3 bg-gradient-to-r from-transparent via-accent to-accent-2 opacity-90" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px overflow-hidden bg-gradient-to-r from-transparent via-accent-2/20 to-transparent">
        <div className="lapse-edge-beam-reverse h-full w-1/4 bg-gradient-to-r from-transparent via-accent-2 to-accent opacity-70" />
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
      className={`group relative inline-flex min-h-[38px] items-center justify-center gap-2 overflow-hidden rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.985] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative inline-flex items-center gap-2">{children}</span>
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
    blue: "border-line bg-bg-subtle/80 text-ink-muted",
    emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    violet: "border-accent/25 bg-accent/10 text-accent",
    amber: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  };
  const dotBg = {
    blue: "bg-accent",
    emerald: "bg-emerald-500",
    violet: "bg-accent",
    amber: "bg-amber-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium ${colors[tone]}`}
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
