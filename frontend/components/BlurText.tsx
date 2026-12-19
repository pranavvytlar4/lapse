"use client";

import { useEffect, useState } from "react";

interface BlurTextProps {
  text: string;
  className?: string;
  highlightWords?: string[];
  delayStepMs?: number;
}

export function BlurText({
  text,
  className = "",
  highlightWords = [],
  delayStepMs = 40,
}: BlurTextProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setVisible(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const words = text.split(" ");
  const highlights = new Set(highlightWords.map((w) => w.toLowerCase()));

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] gap-y-0.5 ${className}`}>
      {words.map((word, idx) => {
        const clean = word.replace(/[.,!?]/g, "").toLowerCase();
        const isHighlighted = highlights.has(clean);
        return (
          <span
            key={`${word}-${idx}`}
            style={{ transitionDelay: `${idx * delayStepMs}ms` }}
            className={`inline-block transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible
                ? "translate-y-0 scale-100 opacity-100 blur-0"
                : "translate-y-3 scale-[0.96] opacity-0 blur-[8px]"
            } ${
              isHighlighted
                ? "lapse-shiny-text bg-gradient-to-r from-blue-600 via-violet-500 via-45% to-sky-400 bg-clip-text text-transparent dark:from-blue-400 dark:via-white/95 dark:via-50% dark:to-violet-400"
                : ""
            }`}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
}
