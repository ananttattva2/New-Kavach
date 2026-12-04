"use client";

import { useEffect, useRef } from "react";

const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const duration = 650;

export default function AnimatedFigure({ value }: { value: number | string }) {
  const live = useRef<HTMLSpanElement>(null);
  const final = typeof value === "number" ? format.format(value) : value;

  useEffect(() => {
    const node = live.current;
    if (!node || typeof value !== "number") return;
    node.textContent = final;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (value === 0 || motion.matches) return;

    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      if (progress === 1 || motion.matches) {
        node.textContent = final;
        return;
      }
      const eased = 1 - (1 - progress) ** 3;
      const current = value * eased;
      node.textContent = format.format(Number.isInteger(value) ? Math.round(current) : current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [final, value]);

  return (
    <>
      <span className="sr-only print:hidden">{final}</span>
      <span ref={live} aria-hidden="true" className="print:hidden">{final}</span>
      <span aria-hidden="true" className="hidden print:inline">{final}</span>
    </>
  );
}
