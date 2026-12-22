import Link from "next/link";
import { floorPrice, getGame } from "@/lib/games";
import { money } from "@/lib/money";
import { Art } from "@/components/ui/art";
import { PriceWall } from "@/components/ui/price-wall";
import { SlowToggle } from "@/components/ui/slow-toggle";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

export function Ways() {
  const game = getGame("night-plow");
  return (
    <section id="ways" className={styles.section} aria-labelledby="ways-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="ways-title">Two ways to play</h2>
          <p>Both take one of your three rounds for the day, and both leave the price where they found it.</p>
        </div>
        <div className={styles.ways}>
          <div className={styles.wayArt}>
            <Art game={game} sizes="(max-width: 700px) 92vw, 34vw" />
          </div>
          <div className={styles.wayList}>
            <article>
              <h3>Play it yourself</h3>
              <p>Mouse, touch or arrow keys. Drag the bat, or press left and right. The bat turns the ball.</p>
            </article>
            <article>
              <h3>Let the shop play it for you</h3>
              <p>The computer takes the bat, runs a full round and writes your best price on the wall. One tap.</p>
            </article>
            <article>
              <h3>Slower ball</h3>
              <p>The whole round runs at about two thirds of full speed. It is held in this browser, and you can turn it off whenever.</p>
              <SlowToggle />
            </article>
          </div>
        </div>
        <div className={styles.wayPrice}>
          <PriceWall game={game} />
          <p>
            Night Plow starts at {money(game.price * 100)} and the lowest it can go is {money(floorPrice(game))}.
            <Link href="/#floors"> See every floor</Link>.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
