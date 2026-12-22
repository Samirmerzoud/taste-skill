"use client";

import { useEffect, useRef, useState } from "react";
import { useShop } from "@/lib/store";

/** Confirms an add without sending the reader away from where they were. */
export function BagToast() {
  const { bag } = useShop();
  const [message, setMessage] = useState("");
  const previous = useRef(bag.length);

  useEffect(() => {
    if (bag.length <= previous.current) {
      previous.current = bag.length;
      return;
    }
    previous.current = bag.length;
    const count = bag.length;
    const show = setTimeout(() => {
      setMessage(count === 1 ? "Added. One game in the bag." : `Added. ${count} games in the bag.`);
    }, 0);
    const hide = setTimeout(() => setMessage(""), 2800);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [bag.length]);

  return (
    <div className="toast" role="status" data-show={message ? "" : undefined}>
      {message}
    </div>
  );
}
