import Link from "next/link";
import { FEATURED, floorPrice, getGame } from "@/lib/games";
import { money } from "@/lib/money";
import { Art } from "@/components/ui/art";
import { Icon } from "@/components/ui/icon";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

export function Rounds() {
  const game = getGame(FEATURED);
  return (
    <section id="round" className={`${styles.section} ${styles.roundBand}`} aria-labelledby="round-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="round-title">What one round is like</h2>
          <p>Thirty seconds, one ball, and the clock is the only thing that stops you.</p>
        </div>
        <ol className={styles.steps}>
          <li>
            <strong>Thirty seconds</strong>
            <span>The clock runs down while you keep the ball in play.</span>
          </li>
          <li>
            <strong>One hundred and sixteen bricks</strong>
            <span>Every brick you break comes off the price, at {money(game.brickCents)} each on this wall.</span>
          </li>
          <li>
            <strong>Two more balls</strong>
            <span>A new ball joins after fourteen bricks, up to three at once.</span>
          </li>
          <li>
            <strong>Losing a ball</strong>
            <span>The round carries on and you lose six tenths of a second. Only an empty room ends it.</span>
          </li>
          <li>
            <strong>The wall left standing</strong>
            <span>Whatever is still up when the clock stops stays on the price.</span>
          </li>
          <li>
            <strong>A wall you clear</strong>
            <span>The round ends early and the price stops where it is.</span>
          </li>
        </ol>
        <figure className={styles.still}>
          <Art game={game} shot="still" sizes="(max-width: 700px) 92vw, 60vw" alt="A milk float drifting round a bend at night while a rival floats past." />
          <figcaption className="fact-line">Lowest this wall can reach: {money(floorPrice(game))}.</figcaption>
        </figure>
        <p className={styles.aside}>
          <Link href="/how/">
            Play a whole round by mouse, touch or keyboard <Icon name="arrow" />
          </Link>
        </p>
      </Reveal>
    </section>
  );
}
