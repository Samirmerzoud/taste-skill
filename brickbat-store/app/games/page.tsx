import type { Metadata } from "next";
import { PageShift } from "@/components/ui/page-shift";
import Link from "next/link";
import { Art } from "@/components/ui/art";
import { PriceWall } from "@/components/ui/price-wall";
import { GAMES, floorPrice } from "@/lib/games";
import { money } from "@/lib/money";
import styles from "./shelf.module.css";
import { Reveal } from "@/components/ui/reveal";

export const metadata: Metadata = { title: "All games", description: "Every game on Brickbat, with its wall and its floor." };

export default function ShelfPage() {
  const rows = [...GAMES].sort((a, b) => b.price - a.price);
  return (
  <PageShift>
    <section id="shelf" className={styles.shelfPage} aria-labelledby="all-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h1 id="all-title">All eight games</h1>
          <p>
            The wall is the full price in bricks. The price under it is this browser’s held price when you have one,
            and the full price when you have not.
          </p>
        </div>
        <ul className={styles.list}>
          {rows.map((game) => (
            <li key={game.slug} className={styles.row}>
              <Link href={`/games/${game.slug}/`} className={styles.thumbLink} aria-label={game.title}>
                <Art game={game} sizes="(max-width: 700px) 34vw, 18vw" className={styles.thumb} />
              </Link>
              <div className={styles.info}>
                <h2>
                  <Link href={`/games/${game.slug}/`}>{game.title}</Link>
                </h2>
                <p>{game.line}</p>
                <p className={styles.platforms}>{game.systems}</p>
              </div>
              <PriceWall game={game} className={styles.price} />
              <p className={styles.floor}>Floor {money(floorPrice(game))}</p>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  </PageShift>
  );
}
