"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Raises content into view once it scrolls in. Content starts visible in the
 * HTML; only after this mounts does it arm the hidden state, so no-JS and
 * reduced-motion readers get the page as written.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  stagger = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  stagger?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("armed");
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.classList.add("in");
            el.setAttribute("data-in", "");
            io.disconnect();
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const style: CSSProperties | undefined = delay
    ? ({ "--d": `${delay}ms` } as CSSProperties)
    : undefined;

  return (
    <div ref={ref} className={className} style={style} data-stagger={stagger || undefined}>
      {children}
    </div>
  );
}
