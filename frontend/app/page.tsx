"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Database,
  FilePlus2,
  LayoutDashboard,
} from "lucide-react";
import { TypewriterText } from "@/components/TypewriterText";
import { KeyBanner } from "@/components/KeyBanner";
import { Magnetic } from "@/components/Magnetic";
import { BlurFade, ShimmerLink } from "@/components/SpotlightCard";
import { api, type SampleLoadResponse } from "@/lib/api";

export default function HomePage() {
  const [hasRecords, setHasRecords] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [sampleInfo, setSampleInfo] = useState<SampleLoadResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const data = await api.getAnalytics();
      setHasRecords((data?.total ?? 0) > 0);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : null);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleLoadSample = async () => {
    setLoadingSample(true);
    setErrorMessage(null);
    try {
      const res = await api.loadSampleData();
      setSampleInfo(res);
      setHasRecords(res.total_in_workspace > 0);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load sample data.");
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <div
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="relative flex min-h-[calc(100vh-8.5rem)] select-none flex-col items-center justify-center py-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden"
      >
        <div className="lapse-aurora-a absolute h-72 w-72 -translate-x-24 -translate-y-8 rounded-full bg-blue-500/14 blur-3xl dark:bg-blue-500/20" />
        <div className="lapse-aurora-b absolute h-64 w-64 translate-x-24 translate-y-6 rounded-full bg-violet-500/12 blur-3xl dark:bg-violet-500/18" />
        <div className="lapse-ring-pulse absolute h-[28rem] w-[28rem] rounded-full border border-blue-400/20 dark:border-blue-400/15" />
        <div className="lapse-orbit-slow absolute h-[34rem] w-[34rem] rounded-full border border-dashed border-violet-400/15 dark:border-sky-300/10">
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.9)]" />
        </div>
        <div className="lapse-orbit-reverse absolute h-[22rem] w-[22rem] rounded-full border border-blue-300/10 dark:border-violet-400/10">
          <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-violet-400/75 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
        </div>
        <span className="lapse-float-orb absolute top-[22%] left-[18%] h-2 w-2 rounded-full bg-blue-400/60 blur-[1px]" />
        <span
          style={{ animationDelay: "3.2s" }}
          className="lapse-float-orb absolute right-[20%] bottom-[24%] h-2.5 w-2.5 rounded-full bg-violet-400/55 blur-[1px]"
        />
      </div>

      <KeyBanner errorMessage={errorMessage} />

      <section className="mx-auto w-full max-w-4xl space-y-6 text-center">
        <h1 className="text-3xl font-bold uppercase tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          <TypewriterText
            text="REMEMBER EVERY TEMPORARY BYPASS. PREVENT THE NEXT MISTAKE."
            highlightWords={["TEMPORARY", "BYPASS"]}
            typingSpeedMs={42}
            deletingSpeedMs={20}
            pauseMs={4200}
          />
        </h1>

        <BlurFade delayMs={180}>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            Track why temporary engineering exceptions were approved, record what happened
            afterwards, check live dependency conditions, and review renewals with full context.
          </p>
        </BlurFade>

        <BlurFade delayMs={280}>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Magnetic>
              <div className="relative inline-flex">
                <span
                  aria-hidden="true"
                  className="lapse-btn-glow pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-blue-600/35 to-violet-600/35 blur-md"
                />
                <ShimmerLink href="/dashboard" className="group relative active:scale-95">
                  <LayoutDashboard className="h-4 w-4 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                  Open Dashboard
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </ShimmerLink>
              </div>
            </Magnetic>

            <Magnetic>
              <Link
                href="/exceptions/new"
                className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:text-blue-700 hover:shadow-md active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-500/60 dark:hover:text-blue-300"
              >
                <FilePlus2 className="h-4 w-4 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6" />
                Create Exception
              </Link>
            </Magnetic>

            <Magnetic>
              <button
                type="button"
                disabled={loadingSample}
                onClick={handleLoadSample}
                className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400 hover:text-violet-700 hover:shadow-md active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
              >
                <Database className="h-4 w-4 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                {loadingSample
                  ? "Loading..."
                  : hasRecords
                  ? "Sample Data Ready"
                  : "Load Sample Data"}
              </button>
            </Magnetic>
          </div>
        </BlurFade>

        {sampleInfo && (
          <div className="lapse-fade-in mx-auto max-w-xl border-l-2 border-blue-500 bg-blue-500/[0.07] px-4 py-2 text-left text-xs font-medium text-blue-900 dark:text-blue-100">
            {sampleInfo.message}{" "}
            <Link href="/dashboard" className="underline underline-offset-2">
              View on Dashboard
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
