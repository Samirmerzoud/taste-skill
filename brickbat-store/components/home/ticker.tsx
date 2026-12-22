"use client";

import { useState } from "react";
import styles from "./home.module.css";

const ITEMS = [
  "Three rounds a day",
  "Best price held 24 hours",
  "The floor is printed on the wall",
  "Play free, buy if you like",
  "Nothing here takes money",
  "Eight games, eight walls",
];

/** A moving band of shop rules, with a pause for anyone who wants it still. */
export function Ticker() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={styles.ticker} data-paused={paused || undefined}>
      <div className={styles.track}>
        {[0, 1].map((copy) => (
          <p key={copy} aria-hidden={copy === 1 || undefined}>
            {ITEMS.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
        ))}
      </div>
      <button
        type="button"
        className={styles.tickerPause}
        onClick={() => setPaused((value) => !value)}
        aria-pressed={paused}
      >
        {paused ? "Play" : "Pause"}
        <span className="sr-only"> the moving line</span>
      </button>
    </div>
  );
}
