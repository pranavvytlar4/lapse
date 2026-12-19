"use client";

import { useEffect, useRef } from "react";

interface Particle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  energy: number;
  seed: number;
}

const LOGICAL_SIZE = 360;
const STEP = 8;
const ODD_ROW_OFFSET = 3.84;
const SPRING = 0.14;
const DAMPING = 0.78;
const HOVER_RADIUS = 76;
const BURST_RADIUS = 130;
const GLYPHS = [":", "-", "=", "+", "*", "×", "#", "%"];

function sampleLogoParticles(): Particle[] {
  const off = document.createElement("canvas");
  off.width = LOGICAL_SIZE;
  off.height = LOGICAL_SIZE;
  const octx = off.getContext("2d", { willReadFrequently: true });
  if (!octx) return [];

  octx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
  // Scale LAPSE's 64x64 mark generously into the 360x360 box, centered cleanly
  const scale = 5.4;
  const pad = (LOGICAL_SIZE - 64 * scale) * 0.5;
  octx.save();
  octx.translate(pad, pad);
  octx.scale(scale, scale);

  octx.strokeStyle = "#000000";
  octx.fillStyle = "#000000";
  octx.lineCap = "round";
  octx.lineJoin = "round";

  const mainL = new Path2D("M16 12V44C16 48.4183 19.5817 52 24 52H48");
  octx.lineWidth = 8.4;
  octx.stroke(mainL);

  const outerArc = new Path2D("M28 16C39.0457 16 48 24.9543 48 36");
  octx.lineWidth = 6.8;
  octx.stroke(outerArc);

  const innerArc = new Path2D("M28 28C32.4183 28 36 31.5817 36 36");
  octx.lineWidth = 5.8;
  octx.stroke(innerArc);

  octx.beginPath();
  octx.arc(48, 16, 5.2, 0, Math.PI * 2);
  octx.fill();
  octx.restore();

  const data = octx.getImageData(0, 0, LOGICAL_SIZE, LOGICAL_SIZE).data;
  const particles: Particle[] = [];
  let rowIndex = 0;

  for (let y = STEP * 0.5; y < LOGICAL_SIZE; y += STEP) {
    const xShift = rowIndex % 2 === 1 ? ODD_ROW_OFFSET : 0;
    for (let x = STEP * 0.5 + xShift; x < LOGICAL_SIZE; x += STEP) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= LOGICAL_SIZE || iy >= LOGICAL_SIZE) continue;
      const alpha = data[(iy * LOGICAL_SIZE + ix) * 4 + 3];
      if (alpha > 110) {
        const seed = Math.random() * 1000;
        particles.push({
          ox: x,
          oy: y,
          x,
          y,
          vx: 0,
          vy: 0,
          energy: 0,
          seed,
        });
      }
    }
    rowIndex += 1;
  }

  return particles;
}

export function ParticleLogo({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(isDark);
  darkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particles = sampleLogoParticles();
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false };

    const toLocal = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const sx = LOGICAL_SIZE / Math.max(1, rect.width);
      const sy = LOGICAL_SIZE / Math.max(1, rect.height);
      return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy,
        inside:
          clientX >= rect.left - 24 &&
          clientX <= rect.right + 24 &&
          clientY >= rect.top - 24 &&
          clientY <= rect.bottom + 24,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const next = toLocal(e.clientX, e.clientY);
      if (pointer.inside && next.inside) {
        pointer.vx = Math.max(-28, Math.min(28, next.x - pointer.x));
        pointer.vy = Math.max(-28, Math.min(28, next.y - pointer.y));
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = next.x;
      pointer.y = next.y;
      pointer.inside = next.inside;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reduce) return;
      const pt = toLocal(e.clientX, e.clientY);
      if (!pt.inside) return;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const dx = p.x - pt.x;
        const dy = p.y - pt.y;
        const dist = Math.hypot(dx, dy);
        if (dist < BURST_RADIUS && dist > 0.001) {
          const factor = 1 - dist / BURST_RADIUS;
          const force = factor * 12;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
          p.energy = Math.min(1, p.energy + factor * 0.95);
        }
      }
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    let raf = 0;
    let tick = 0;

    const render = () => {
      raf = requestAnimationFrame(render);
      if (document.hidden) return;
      tick += 0.04;

      const speed = Math.hypot(pointer.vx, pointer.vy);
      pointer.vx *= 0.85;
      pointer.vy *= 0.85;

      ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
      ctx.font = "700 12px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const dark = darkRef.current;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (!reduce) {
          if (pointer.inside) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < HOVER_RADIUS && dist > 0.001) {
              const n = 1 - dist / HOVER_RADIUS;
              const influence = n * n;
              const force = influence * (4.2 + 0.28 * speed);
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
              p.energy = Math.min(1, p.energy + influence * 0.35);
            }
          }

          p.vx += (p.ox - p.x) * SPRING;
          p.vy += (p.oy - p.y) * SPRING;
          p.vx *= DAMPING;
          p.vy *= DAMPING;
          p.x += p.vx;
          p.y += p.vy;
          p.energy *= 0.92;
        }

        const disp = Math.hypot(p.x - p.ox, p.y - p.oy);
        const vel = Math.hypot(p.vx, p.vy);
        const s = Math.min(1, p.energy + disp / 22 + vel / 8);

        if (s > 0.2) {
          const glyphIndex = Math.min(
            GLYPHS.length - 1,
            Math.floor((Math.sin(tick * 2 + p.seed) * 0.5 + 0.5) * 2 + s * (GLYPHS.length - 2))
          );
          const alpha = Math.min(1, 0.55 + s * 0.45);
          if (dark) {
            ctx.fillStyle =
              s > 0.6
                ? `rgba(165, 243, 252, ${alpha.toFixed(3)})`
                : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle =
              s > 0.6
                ? `rgba(79, 70, 229, ${alpha.toFixed(3)})`
                : `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
          }
          ctx.fillText(GLYPHS[glyphIndex], p.x, p.y);
        } else {
          const alpha = dark ? 0.92 : 0.88;
          ctx.fillStyle = dark ? `rgba(255, 255, 255, ${alpha})` : `rgba(15, 23, 42, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full opacity-55 blur-3xl dark:opacity-70"
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklab, var(--accent) 28%, transparent) 0%, color-mix(in oklab, var(--accent-2) 14%, transparent) 45%, transparent 74%)",
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="relative h-[260px] w-[260px] cursor-pointer drop-shadow-[0_0_24px_rgba(79,70,229,0.08)] sm:h-[310px] sm:w-[310px] lg:h-[360px] lg:w-[360px] dark:drop-shadow-[0_0_34px_rgba(255,255,255,0.24)]"
      />
    </div>
  );
}

