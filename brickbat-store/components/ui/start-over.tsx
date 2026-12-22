"use client";

import { useState } from "react";
import { startOver } from "@/lib/store";

export function StartOver() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button quiet"
        onClick={() => {
          startOver();
          setDone(true);
        }}
      >
        Reset my prices and bag
      </button>
      <p role="status">{done && "Done. Every wall is back at full price."}</p>
    </>
  );
}
