"use client";

import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
  color: string;
}

const SPARK_COLORS = ["#3b82f6", "#8b5cf6", "#38bdf8"];

export function ClickSpark({ children }: { children: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const duration = 380;
    const radius = 22;
    const sparkCount = 8;

    const render = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const remaining: Spark[] = [];

      for (const spark of sparksRef.current) {
        const elapsed = now - spark.startTime;
        if (elapsed >= duration) continue;
        remaining.push(spark);

        const t = elapsed / duration;
        const eased = 1 - Math.pow(1 - t, 3);
        const dist = eased * radius;
        const len = Math.max(1.5, (1 - t) * 7);

        const x1 = spark.x + Math.cos(spark.angle) * dist;
        const y1 = spark.y + Math.sin(spark.angle) * dist;
        const x2 = spark.x + Math.cos(spark.angle) * (dist + len);
        const y2 = spark.y + Math.sin(spark.angle) * (dist + len);

        ctx.strokeStyle = spark.color;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.lineWidth = 1.75;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      sparksRef.current = remaining;
      if (remaining.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const now = performance.now();
      for (let i = 0; i < sparkCount; i++) {
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle: (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
          startTime: now,
          color: SPARK_COLORS[i % SPARK_COLORS.length],
        });
      }
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", handlePointerDown);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />
      {children}
    </>
  );
}
