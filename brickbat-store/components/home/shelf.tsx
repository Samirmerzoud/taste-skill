import Link from "next/link";
import { GAMES } from "@/lib/games";
import { PriceWall } from "@/components/ui/price-wall";
import { ViewTransition, type CSSProperties } from "react";
import { Art } from "@/components/ui/art";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";
import { Tilt } from "@/components/ui/tilt";

export function Shelf() {
  return (
    <section id="games" className={styles.section} aria-labelledby="shelf-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="shelf-title">Eight games, eight walls</h2>
          <p>
            Every wall is the price spelled out in bricks. The number is what you pay if you buy straight away, and
            what you start the round from.
          </p>
        </div>
        <ul className={styles.shelf}>
          {GAMES.map((game, index) => (
            <li
              key={game.slug}
              className={styles.game}
              data-rise
              style={{ "--i": index } as CSSProperties}
            >
              <Tilt>
                <Link
                  href={`/games/${game.slug}/`}
                  className={styles.cover}
                  transitionTypes={["nav-forward"]}
                >
                <ViewTransition name={`cover-${game.slug}`} share="morph" default="none">
                    <Art game={game} sizes="(max-width: 700px) 44vw, 22vw" />
                  </ViewTransition>
                  <span>{game.title}</span>
                </Link>
              </Tilt>
              <p className={styles.line}>{game.line}</p>
              <PriceWall game={game} />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
