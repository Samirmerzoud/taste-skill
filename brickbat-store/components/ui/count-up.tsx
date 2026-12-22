"use client";

import { useEffect, useRef } from "react";
import { money } from "@/lib/money";

/**
 * Ticks a price up to its final value once. The server already renders the
 * final figure, so the page reads correctly before any of this runs.
 */
export function CountUp({ to, delay = 350 }: { to: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = to * 100;
    let frame = 0;
    let start = 0;
    const duration = 950;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = money(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else el.textContent = money(target);
    };
    const hold = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(hold);
      cancelAnimationFrame(frame);
    };
  }, [to, delay]);

  return <span ref={ref}>{money(to * 100)}</span>;
}
