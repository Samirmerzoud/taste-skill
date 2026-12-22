import Link from "next/link";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

export function Close() {
  return (
    <section id="close" className={styles.section} aria-labelledby="close-title">
      <Reveal className={`${styles.inner} ${styles.closing}`} stagger>
        <div className={styles.heading}>
          <h2 id="close-title">Your bag</h2>
          <p>
            Held prices wait in the bag for twenty four hours. Nothing is taken from you here: the order is written
            into this browser and nowhere else.
          </p>
        </div>
        <Link className="button" href="/bag/">
          Open the bag
        </Link>
      </Reveal>
    </section>
  );
}
