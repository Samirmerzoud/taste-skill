"use client";

import Link from "next/link";
import { useShop } from "@/lib/store";
import { Icon } from "./icon";
import styles from "./frame.module.css";

export function BagLink() {
  const { bag } = useShop();
  return (
    <Link href="/bag/" className={styles.bag}>
      <Icon name="bag" />
      <span>
        Bag
        {bag.length > 0 && (
          <>
            <span aria-hidden="true" key={bag.length} className={styles.count}> {bag.length}</span>
            <span className="sr-only">, {bag.length === 1 ? "one game" : `${bag.length} games`} inside</span>
          </>
        )}
      </span>
    </Link>
  );
}
