import Link from "next/link";
import { BagLink } from "./bag-link";
import styles from "./frame.module.css";
import { Logo } from "./logo";

export function Header() {
  return (
    <header className={styles.header} style={{ viewTransitionName: "site-header" }}>
      <Link href="/" className={styles.brand} transitionTypes={["nav-back"]}>
        <Logo />
      </Link>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/#games">Games</Link>
        <Link href="/#round" className={styles.wide}>
          How a round goes
        </Link>
        <Link href="/#questions" className={styles.wide}>
          Questions
        </Link>
        <button type="button" className="paletteHint" data-open-palette>
          Search <kbd aria-hidden="true">Ctrl K</kbd>
          <span className="sr-only">opens the game finder</span>
        </button>
        <BagLink />
      </nav>
    </header>
  );
}
