"use client";

import { useState } from "react";
import { setPreference, useShop } from "@/lib/store";

export function SlowToggle() {
  const { slow } = useShop();
  const [said, setSaid] = useState("");
  return (
    <>
      <label className="switch">
        <input
          type="checkbox"
          checked={slow}
          onChange={(event) => {
            setPreference("slow", event.target.checked);
            setSaid(event.target.checked ? "Slower ball is on." : "Slower ball is off.");
          }}
        />
        <span aria-hidden="true" />
        Slower ball
      </label>
      <p role="status">{said}</p>
    </>
  );
}
