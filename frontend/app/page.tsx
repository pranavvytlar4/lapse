"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  BellOff,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  GitCompareArrows,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  PackageCheck,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Magnetic } from "@/components/Magnetic";
import { ParticleLogo } from "@/components/ParticleLogo";
import { SpotlightCard } from "@/components/SpotlightCard";
import { useTheme } from "@/components/ThemeProvider";

const ROTATING_PHRASES = [
  "FULL CONTEXT.",
  "CLEAR MEMORY.",
  "ZERO GUESSWORK.",
  "LIVE CHECKS.",
];

const HERO_LINE_1 = "REMEMBER EVERY";
const HERO_LINE_2 = "EXCEPTION WITH";
const SUBTITLE_TEXT =
  "Track why temporary engineering exceptions were approved, check live conditions, and review";
const SUBTITLE_HIGHLIGHT = "renewals with full memory.";

const PHRASE_GRADIENT =
  "linear-gradient(108deg, var(--accent) 0%, var(--accent-2) 28%, color-mix(in oklab, var(--ink) 86%, var(--accent-2)) 50%, var(--accent-2) 72%, var(--accent) 100%)";

const CATEGORIES = [
  {
    label: "Disabled security check",
    detail: "e.g. verify=False, # nosec",
    icon: ShieldAlert,
    tone: "text-rose-500 bg-rose-500/12 border-rose-500/25",
  },
  {
    label: "Skipped test",
    detail: "e.g. @pytest.mark.skip",
    icon: SkipForward,
    tone: "text-amber-600 dark:text-amber-400 bg-amber-500/12 border-amber-500/25",
  },
  {
    label: "Muted alert",
    detail: "e.g. silenced latency pages",
    icon: BellOff,
    tone: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/12 border-cyan-500/25",
  },
  {
    label: "Extra access",
    detail: "e.g. temporary admin grants",
    icon: KeyRound,
    tone: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/12 border-indigo-500/25",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Capture the bypass",
    description:
      "Paste a PR diff to auto-detect risky workarounds (verify=False, # nosec, skipped tests, muted alerts, extra access) or enter the reason manually.",
    icon: ScanSearch,
    tone: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/15 border-indigo-500/25",
  },
  {
    step: "02",
    title: "Structure the end condition",
    description:
      "Turn written context into a verifiable condition — dependency version, deadline, ticket, metric, or manual check — reviewed and confirmed by an engineer.",
    icon: ClipboardCheck,
    tone: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/15 border-cyan-500/25",
  },
  {
    step: "03",
    title: "Verify live conditions",
    description:
      "Evaluate requirements.txt deterministically using plain Python PEP 440 parsing (MET, NOT MET, or CAN'T TELL) and flag systems with repeated exceptions.",
    icon: PackageCheck,
    tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/25",
  },
  {
    step: "04",
    title: "Learn from outcomes",
    description:
      "Toggle Memory OFF vs ON during renewal review. Facts stay separated from predictions, every past claim cites a stored SQLite record, and recorded outcomes immediately inform future advice.",
    icon: GitCompareArrows,
    tone: "text-amber-600 dark:text-amber-400 bg-amber-500/15 border-amber-500/25",
  },
];

const FEATURES = [
  {
    href: "/dashboard",
    title: "Dashboard & Hygiene Score",
    description:
      "Load 40 sample exceptions across 12 months, inspect trends and category blast radius, spot repeated systems, and export a Markdown audit report.",
    icon: LayoutDashboard,
    tone: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/15 border-indigo-500/25",
  },
  {
    href: "/exceptions/new",
    title: "PR & Code Bypass Scanner",
    description:
      "Detect temporary bypasses inside code snippets or PR diffs and pre-fill structured exception forms with one click.",
    icon: FileCode2,
    tone: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/15 border-cyan-500/25",
  },
  {
    href: "/renewal",
    title: "Renewal Center",
    description:
      "Triage expired, upcoming, and active queues with a live Memory ON/OFF switch, grounded citations, and quick restore/renew/incident actions.",
    icon: GitCompareArrows,
    tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/25",
  },
  {
    href: "/dependencies",
    title: "Dependency Checker",
    description:
      "Upload or paste requirements.txt for deterministic PEP 440 verification that returns MET, NOT MET, or explicit CAN'T TELL.",
    icon: PackageCheck,
    tone: "text-amber-600 dark:text-amber-400 bg-amber-500/15 border-amber-500/25",
  },
];

export default function HomePage() {
  const { theme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  const [revealed, setRevealed] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setRevealed(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPhraseIdx((idx) => (idx + 1) % ROTATING_PHRASES.length);
    }, 3400);
    return () => window.clearInterval(interval);
  }, []);

  const line1Words = HERO_LINE_1.split(" ");
  const line2Words = HERO_LINE_2.split(" ");
  const subWords = SUBTITLE_TEXT.split(" ");
  const highlightWords = SUBTITLE_HIGHLIGHT.split(" ");
  const currentPhrase = ROTATING_PHRASES[phraseIdx];

  return (
    <div className="w-full">
      {/* Above-the-fold Split Hero (Benchroom layout preserved exactly) */}
      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col justify-center px-4 py-10 sm:px-8 sm:py-14">
        <div className="grid w-full grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
          <section className="order-2 space-y-7 text-center md:order-1 md:col-span-7 md:text-left">
            <h1 className="text-balance text-2xl font-semibold tracking-[-0.02em] text-ink uppercase sm:text-4xl lg:text-5xl lg:leading-[1.12]">
              <span className="block">
                {line1Words.map((word, i) => (
                  <span
                    key={`l1-${word}-${i}`}
                    style={{ transitionDelay: `${40 + i * 55}ms` }}
                    className={`mr-[0.26em] inline-block transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      revealed
                        ? "translate-y-0 opacity-100 blur-0"
                        : "translate-y-3 opacity-0 blur-[8px]"
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </span>

              <span className="block">
                {line2Words.map((word, i) => (
                  <span
                    key={`l2-${word}-${i}`}
                    style={{ transitionDelay: `${40 + (line1Words.length + i) * 55}ms` }}
                    className={`mr-[0.26em] inline-block transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      revealed
                        ? "translate-y-0 opacity-100 blur-0"
                        : "translate-y-3 opacity-0 blur-[8px]"
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </span>

              <span className="relative mt-1.5 block min-h-[1.28em] sm:mt-2">
                <span
                  key={phraseIdx}
                  className="animate-phrase-in relative inline-block overflow-hidden"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 select-none text-accent/30 blur-lg dark:text-accent/40"
                  >
                    {currentPhrase}
                  </span>
                  <span
                    className="animate-ai-gradient relative inline-block bg-clip-text text-transparent"
                    style={{ backgroundImage: PHRASE_GRADIENT }}
                  >
                    {currentPhrase}
                  </span>
                  <span
                    aria-hidden="true"
                    className="animate-phrase-shimmer pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 32%, color-mix(in oklab, var(--accent-2) 52%, transparent) 50%, transparent 68%)",
                    }}
                  />
                </span>
              </span>
            </h1>

            <p className="mx-auto max-w-xl text-pretty text-sm leading-relaxed tracking-wide text-ink-muted uppercase sm:text-base md:mx-0">
              {subWords.map((word, i) => (
                <span
                  key={`s-${i}`}
                  style={{ transitionDelay: `${280 + i * 24}ms` }}
                  className={`mr-[0.28em] inline-block transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    revealed
                      ? "translate-y-0 opacity-100 blur-0"
                      : "translate-y-2 opacity-0 blur-[6px]"
                  }`}
                >
                  {word}
                </span>
              ))}
              {highlightWords.map((word, i) => (
                <span
                  key={`h-${i}`}
                  style={{ transitionDelay: `${280 + (subWords.length + i) * 24}ms` }}
                  className={`mr-[0.28em] inline-block font-medium text-ink/90 transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    revealed
                      ? "translate-y-0 opacity-100 blur-0"
                      : "translate-y-2 opacity-0 blur-[6px]"
                  }`}
                >
                  {word}
                </span>
              ))}
            </p>

            <div className="flex flex-wrap justify-center gap-3.5 pt-1 md:justify-start">
              <Magnetic strength={0.15}>
                <Link
                  href="/dashboard"
                  className="group relative inline-flex min-h-[50px] items-center justify-center gap-2.5 overflow-hidden rounded-full bg-accent px-7 py-3 text-sm font-semibold text-accent-ink shadow-[0_14px_34px_-10px_var(--glow)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.985]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  <LayoutGrid className="relative h-4 w-4" />
                  <span className="relative">Go to Dashboard</span>
                </Link>
              </Magnetic>
            </div>
          </section>

          <div className="order-1 flex items-center justify-center md:order-2 md:col-span-5">
            <ParticleLogo isDark={isDark} />
          </div>
        </div>

        <a
          href="#about"
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-bg-elev/70 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted backdrop-blur-md transition hover:border-accent/40 hover:text-ink md:inline-flex"
        >
          How it works
          <ArrowDown className="h-3 w-3" />
        </a>
      </div>

      {/* Below-the-fold Content */}
      <div className="mx-auto max-w-6xl space-y-20 px-4 pb-20 pt-8 sm:px-8 sm:pb-24">
        {/* Section 1: About LAPSE */}
        <section id="about" className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-elev/80 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              <Sparkles className="h-3 w-3 text-accent" />
              About LAPSE
            </span>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Temporary exceptions need memory, not just calendar reminders.
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              LAPSE is an engineering decision-memory platform. It records why a temporary bypass
              was approved, what happened afterwards, and whether the original reason still applies
              when renewal time arrives.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <SpotlightCard className="p-6">
              <div className="flex items-center gap-3 border-b border-line pb-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/12 text-rose-500">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Without Memory
                  </div>
                  <h3 className="text-sm font-semibold text-ink">Why reminders fall short</h3>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/80" />
                  <span>
                    Reminders only say an exception expired — they forget why it existed in the
                    first place.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/80" />
                  <span>
                    Teams repeatedly renew waivers on the same service without seeing past outages
                    or alert blind spots.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/80" />
                  <span>
                    Workarounds stay open long after the upstream dependency fix has already
                    shipped.
                  </span>
                </li>
              </ul>
            </SpotlightCard>

            <SpotlightCard className="p-6">
              <div className="flex items-center gap-3 border-b border-line pb-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    With LAPSE
                  </div>
                  <h3 className="text-sm font-semibold text-ink">
                    Evidence-backed renewal decisions
                  </h3>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    Retains the written reason, owner, approver, verifiable end condition, and
                    post-decision outcomes in SQLite.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    Separates <strong className="font-medium text-ink">Facts</strong> from{" "}
                    <strong className="font-medium text-ink">Predictions</strong> and cites only
                    verified stored record IDs.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    Runs deterministic PEP 440 version checks in plain Python instead of guessing.
                  </span>
                </li>
              </ul>
            </SpotlightCard>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.label}
                  className="studio-card flex items-center gap-3 rounded-2xl p-4"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${cat.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink">{cat.label}</div>
                    <div className="truncate font-mono text-[10px] text-ink-muted">
                      {cat.detail}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: How It Works */}
        <section id="how-it-works" className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-elev/80 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              How It Works
            </span>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Four steps from temporary bypass to informed renewal.
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Every exception follows a closed loop — captured once, checked deterministically, and
              remembered the next time someone asks to extend it.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <SpotlightCard key={item.step} className="flex h-full flex-col p-5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{item.description}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* Section 3: Explore the App */}
        <section id="features" className="scroll-mt-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-elev/80 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                Inside the Workspace
              </span>
              <h2 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Explore what you can do in LAPSE.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-subtle/70 px-3 py-1.5 text-xs font-medium text-ink-muted">
              <UserCheck className="h-3.5 w-3.5 text-accent" />
              LAPSE advises only — a person decides.
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link
                  key={feat.href}
                  href={feat.href}
                  className="studio-card group flex h-full flex-col rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${feat.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{feat.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Card */}
        <SpotlightCard className="p-8 text-center sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-96 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, color-mix(in oklab, var(--accent) 65%, transparent), color-mix(in oklab, var(--accent-2) 30%, transparent) 55%, transparent 75%)",
            }}
          />
          <div className="relative mx-auto max-w-xl space-y-4">
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              See decision memory in action.
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Open the Dashboard and click{" "}
              <strong className="font-medium text-ink">Load sample data</strong> to explore 40
              realistic exceptions, run PEP 440 dependency checks, and compare Memory OFF vs ON.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Magnetic strength={0.14}>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-accent-ink shadow-[0_14px_34px_-10px_var(--glow)] transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.985]"
                >
                  <LayoutGrid className="h-4 w-4" />
                  Go to Dashboard
                </Link>
              </Magnetic>
              <Link
                href="/exceptions/new"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-line bg-bg-elev px-6 py-2.5 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-line-strong hover:bg-bg-subtle"
              >
                <ScanSearch className="h-4 w-4 text-ink-muted" />
                Try Bypass Scanner
              </Link>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
