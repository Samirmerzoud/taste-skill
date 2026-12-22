"use client";

import { useEffect } from "react";

/** Primary buttons lean a little toward the pointer, like magnets on a board. */
export function Magnetic() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const buttons = [...document.querySelectorAll<HTMLButtonElement>("button.button, a.button")];
    const move = (event: PointerEvent) => {
      const el = event.currentTarget as HTMLElement;
      const box = el.getBoundingClientRect();
      const x = (event.clientX - (box.left + box.width / 2)) / box.width;
      const y = (event.clientY - (box.top + box.height / 2)) / box.height;
      el.style.setProperty("--mx", `${(x * 4).toFixed(2)}px`);
      el.style.setProperty("--my", `${(y * 3).toFixed(2)}px`);
    };
    const leave = (event: PointerEvent) => {
      const el = event.currentTarget as HTMLElement;
      el.style.setProperty("--mx", "0px");
      el.style.setProperty("--my", "0px");
    };
    for (const el of buttons) {
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
    }
    return () => {
      for (const el of buttons) {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      }
    };
  }, []);

  return null;
}
