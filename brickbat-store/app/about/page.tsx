import type { Metadata } from "next";
import { PageShift } from "@/components/ui/page-shift";
import Link from "next/link";
import styles from "./about.module.css";
import { Reveal } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "About",
  description: "What Brickbat is, how its prices work, and which parts of it are samples.",
};

export default function AboutPage() {
  return (
  <PageShift>
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h1 id="about-title">About Brickbat</h1>
          <p>
            Brickbat is a game shop with one idea in it: a price should be something you can take apart. Every price
            here is a wall of bricks, every brick is a piece of the price, and a thirty second round is how you take
            them down.
          </p>
        </div>

        <div className={styles.blocks}>
          <article>
            <h2>What is real here</h2>
            <p>
              The round, the clock, the balls, the walls, the held prices and the bag all work. They run in your
              browser, and they keep working with the network off.
            </p>
          </article>
          <article>
            <h2>What is a sample</h2>
            <p>
              The eight games are invented, and so are their prices, dates, file sizes and languages. Nothing takes
              money, no account exists, and an order is written into this browser and nowhere else.
            </p>
          </article>
          <article>
            <h2>Where the numbers come from</h2>
            <p>
              The charts on the front page come from a computer player, not from shoppers. Two thousand one hundred
              and sixty rounds set the digit bars, two hundred rounds per game set the usual prices, and one seed
              draws the timeline.
            </p>
          </article>
          <article>
            <h2>What is kept</h2>
            <p>
              Your held prices, rounds used, bag, order, sound and speed live under one key in this browser&apos;s
              storage. Clearing your browser data removes all of it. There is no server holding a copy.
            </p>
          </article>
          <article>
            <h2>Why bricks</h2>
            <p>
              A wall is a price you can see: how much is left, how much is already down, and what one more hit is
              worth. A number in a corner does not show any of that.
            </p>
          </article>
          <article>
            <h2>Playing fair</h2>
            <p>
              Every round is free, three a day for each game, and the same wall is there whether you play it or buy
              straight away. The slower ball runs the whole round at about two thirds of full speed and changes nothing else.
            </p>
          </article>
        </div>

        <p className={styles.link}>
          <Link className="button" href="/games/">
            See the games
          </Link>
          <Link className="button quiet" href="/how/">
            How a round works
          </Link>
        </p>
      </Reveal>
    </section>
  </PageShift>
  );
}
