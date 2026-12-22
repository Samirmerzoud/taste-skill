import Link from "next/link";
import { GAMES } from "@/lib/games";
import styles from "./frame.module.css";
import { StartOver } from "./start-over";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <Link href="/" className={styles.mark} transitionTypes={["nav-back"]}>
        <Logo />
      </Link>
      <nav className={styles.links} aria-label="Games">
        <h2>Games</h2>
        <ul>
          {GAMES.map((game) => (
            <li key={game.slug}>
              <Link href={`/games/${game.slug}/`} transitionTypes={["nav-forward"]}>{game.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav className={styles.links} aria-label="Shop">
        <h2>Shop</h2>
        <ul>
          <li>
            <Link href="/#round">How a round goes</Link>
          </li>
          <li>
            <Link href="/#floors">Lowest prices</Link>
          </li>
          <li>
            <Link href="/#ways">Ways to play</Link>
          </li>
          <li>
            <Link href="/#questions">Questions</Link>
          </li>
          <li>
            <Link href="/bag/">Your bag</Link>
          </li>
        </ul>
      </nav>
      <div className={styles.note}>
        <h2>This is a sample shop</h2>
        <p>
          The games, prices and terms are made up, and no money is taken. Your prices and bag are kept only in this
          browser.
        </p>
        <StartOver />
      </div>
      <p className={styles.legal}>© 2026 Brickbat</p>
    </footer>
  );
}
