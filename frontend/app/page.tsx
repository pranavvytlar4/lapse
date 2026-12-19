"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { Magnetic } from "@/components/Magnetic";
import { ParticleLogo } from "@/components/ParticleLogo";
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
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-8 sm:py-14">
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
    </div>
  );
}
