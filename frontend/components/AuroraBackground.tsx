"use client";

export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg"
    >
      <div className="studio-grid-bg absolute inset-0 hidden opacity-65 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_45%,transparent_100%)] motion-reduce:block" />
      <div
        className="animate-aurora-a absolute -top-44 left-[4%] h-[46rem] w-[52rem] rounded-full opacity-40 will-change-transform dark:opacity-50"
        style={{
          background:
            "radial-gradient(circle at 45% 45%, color-mix(in oklab, var(--accent) 52%, transparent), color-mix(in oklab, var(--accent) 18%, transparent) 38%, transparent 72%)",
        }}
      />
      <div
        className="animate-aurora-b absolute top-[12%] right-[2%] h-[42rem] w-[46rem] rounded-full opacity-32 will-change-transform dark:opacity-42"
        style={{
          background:
            "radial-gradient(circle at 55% 50%, color-mix(in oklab, var(--accent-2) 45%, transparent), color-mix(in oklab, var(--accent-2) 14%, transparent) 40%, transparent 72%)",
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-px opacity-50"
        style={{
          background:
            "linear-gradient(90deg, transparent, color-mix(in oklab, var(--accent) 55%, transparent), transparent)",
        }}
      />
    </div>
  );
}
