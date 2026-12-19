"use client";

import { useEffect, useRef, useState } from "react";

interface Ripple {
  x: number;
  y: number;
  born: number;
}

const MAX_RIPPLES = 5;
const RIPPLE_LIFETIME = 4.2;
const RIPPLE_SPEED = 210;
const RIPPLE_BAND = 72;

export function InteractiveDotGrid({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(isDark);
  darkRef.current = isDark;
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let t = 0;
    let raf = 0;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: 0, targetActive: 0 };
    const ripples: Ripple[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.targetActive = 1;
    };

    const onPointerLeave = () => {
      pointer.targetActive = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY, born: t });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || width <= 0 || height <= 0) return;

      t += 0.024;
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.active += (pointer.targetActive - pointer.active) * 0.08;

      while (ripples.length > 0 && t - ripples[0].born > RIPPLE_LIFETIME) {
        ripples.shift();
      }

      ctx.clearRect(0, 0, width, height);

      const step = width < 640 ? 28 : 26;
      const hoverRadius = width < 640 ? 150 : 215;
      const cols = Math.ceil(width / step) + 2;
      const rows = Math.ceil(height / step) + 2;
      const offsetX = (width - (cols - 1) * step) * 0.5;
      const offsetY = (height - (rows - 1) * step) * 0.5;

      const cx = width * 0.5;
      const cy = height * 0.45;
      const maxDist = Math.hypot(width * 0.5, height * 0.65) || 1;
      const dark = darkRef.current;

      for (let r = 0; r < rows; r += 1) {
        const baseY = offsetY + r * step;
        for (let c = 0; c < cols; c += 1) {
          const baseX = offsetX + c * step;

          const waveY =
            (Math.sin(0.24 * c - 0.14 * r + t) + Math.cos(0.13 * c + 0.22 * r - 0.72 * t)) * 0.5;
          let drawX = baseX;
          let drawY = baseY + 3.2 * waveY;
          let intensity = Math.max(0, (waveY + 0.35) * 0.32);

          if (pointer.active > 0.005) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < hoverRadius) {
              const n = 1 - dist / hoverRadius;
              const i = n * n * pointer.active;
              const wave = Math.sin(0.065 * dist - 4.2 * t) * i * 0.65;
              const push = 8 * i + 4 * wave;
              if (dist > 0.5) {
                drawX += (dx / dist) * push * 0.45;
                drawY += (dy / dist) * push * 0.45 - 6 * i;
              }
              intensity = Math.min(1, intensity + 0.95 * i);
            }
          }

          for (let k = 0; k < ripples.length; k += 1) {
            const rp = ripples[k];
            const age = t - rp.born;
            if (age < 0 || age > RIPPLE_LIFETIME) continue;
            const dx = baseX - rp.x;
            const dy = baseY - rp.y;
            const dist = Math.hypot(dx, dy);
            const delta = Math.abs(dist - age * RIPPLE_SPEED);
            if (delta < RIPPLE_BAND) {
              const e = Math.cos((delta / RIPPLE_BAND) * (Math.PI * 0.5));
              const n = e * e * Math.max(0, 1 - age / RIPPLE_LIFETIME);
              if (dist > 0.5) {
                drawX += (dx / dist) * 7 * n;
                drawY += (dy / dist) * 7 * n - 5 * n;
              }
              intensity = Math.min(1, intensity + 0.9 * n);
            }
          }

          const vDist = Math.hypot(baseX - cx, baseY - cy);
          const v = 1 - 0.42 * Math.min(1, vDist / maxDist);
          const m = Math.max(0, Math.min(1, intensity));
          const radius = (0.95 + 1.95 * m) * (0.88 + 0.12 * v);

          if (dark) {
            const red = Math.round(115 + (m < 0.55 ? 25 * m : -80 * (m - 0.55)));
            const green = Math.round(125 + 88 * m);
            const blue = Math.round(158 + 92 * m);
            const alpha = (0.14 + 0.68 * m) * v;
            ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`;
          } else {
            const red = Math.round(120 - 75 * m);
            const green = Math.round(128 - 22 * m);
            const blue = Math.round(155 + 82 * m);
            const alpha = (0.12 + 0.54 * m) * v;
            ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden"
    />
  );
}

