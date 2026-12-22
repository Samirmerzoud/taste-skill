import type { ReactNode } from "react";
import { ViewTransition } from "react";

/**
 * The page's directional motion: forward links slide the old page left and bring
 * the new one in from the right, back links do the reverse, everything else
 * swaps without a slide.
 */
export function PageShift({ children }: { children: ReactNode }) {
  const types = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" } as const;
  return (
    <ViewTransition enter={types} exit={types} default="none">
      {children}
    </ViewTransition>
  );
}
