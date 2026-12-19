"use client";

import { useRef, useState } from "react";

interface MagneticProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export function Magnetic({ children, strength = 0.16, className = "" }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    const clamp = (v: number) => Math.max(-6, Math.min(6, v));
    setOffset({ x: clamp(dx), y: clamp(dy) });
    setActive(true);
  };

  const onLeave = () => {
    setActive(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
        transition: active
          ? "transform 90ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}
