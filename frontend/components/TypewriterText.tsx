"use client";

import { useEffect, useState } from "react";

interface TypewriterTextProps {
  text: string;
  highlightWords?: string[];
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  pauseMs?: number;
  className?: string;
}

export function TypewriterText({
  text,
  highlightWords = [],
  typingSpeedMs = 42,
  deletingSpeedMs = 20,
  pauseMs = 4200,
  className = "",
}: TypewriterTextProps) {
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setCount(text.length);
      return;
    }

    let timer: number;
    if (!deleting && count < text.length) {
      timer = window.setTimeout(() => setCount((c) => c + 1), typingSpeedMs);
    } else if (!deleting && count >= text.length) {
      timer = window.setTimeout(() => setDeleting(true), pauseMs);
    } else if (deleting && count > 0) {
      timer = window.setTimeout(() => setCount((c) => c - 1), deletingSpeedMs);
    } else {
      timer = window.setTimeout(() => setDeleting(false), 320);
    }

    return () => window.clearTimeout(timer);
  }, [count, deleting, text.length, typingSpeedMs, deletingSpeedMs, pauseMs]);

  const highlights = new Set(highlightWords.map((w) => w.toLowerCase()));
  const words = text.split(" ");

  let offset = 0;
  const renderedWords = words.map((word, idx) => {
    const start = offset;
    const end = start + word.length;
    offset = end + 1;

    const visibleLen = Math.max(0, Math.min(word.length, count - start));
    const showSpace = count > end && idx < words.length - 1;
    if (visibleLen === 0 && !showSpace) return null;

    const clean = word.replace(/[.,!?]/g, "").toLowerCase();
    const isHighlighted = highlights.has(clean);

    return (
      <span key={`${word}-${idx}`}>
        <span
          className={
            isHighlighted
              ? "lapse-shiny-text bg-gradient-to-r from-blue-600 via-violet-500 via-45% to-sky-400 bg-clip-text text-transparent dark:from-blue-400 dark:via-white/95 dark:via-50% dark:to-violet-400"
              : undefined
          }
        >
          {word.slice(0, visibleLen)}
        </span>
        {showSpace ? " " : ""}
      </span>
    );
  });

  return (
    <span className={`relative inline-block ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible select-none">
        {text}
      </span>
      <span aria-hidden="true" className="absolute inset-0">
        {renderedWords}
        <span className="lapse-caret ml-0.5 inline-block h-[0.88em] w-[0.07em] translate-y-[0.08em] rounded-full bg-gradient-to-b from-blue-500 to-violet-500 align-baseline dark:from-sky-400 dark:to-violet-400" />
      </span>
    </span>
  );
}
