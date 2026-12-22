import type { Metadata } from "next";
import { PageShift } from "@/components/ui/page-shift";
import path from "node:path";
import Link from "next/link";
import { PriceNote, RoundActions, StickyBar, WallBox } from "@/components/round/round-parts";
import { RoundStage } from "@/components/round/round-stage";
import { ViewTransition } from "react";
import { Art } from "@/components/ui/art";
import { Icon } from "@/components/ui/icon";
import { brickCount, floorPrice, GAMES, getGame } from "@/lib/games";
import { money } from "@/lib/money";
import styles from "./game.module.css";
import { Reveal } from "@/components/ui/reveal";

export const dynamicParams = false;

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  return {
    title: game.title,
    description: `${game.title} at Brickbat: ${game.line} Play a round to take bricks off the price.`,
    openGraph: { title: game.title, images: [{ url: `/art/${game.slug}-960.webp`, width: 960, height: 635, alt: game.art.alt }] },
  };
}

const USUAL: Record<string, number> = JSON.parse(
  await import("node:fs/promises").then((fs) => fs.readFile(path.join(process.cwd(), "data/usual.json"), "utf8")),
);

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = getGame(slug);

  return (
  <PageShift>
    <>
      <RoundStage game={game} id="game" className={styles.hero}>
        <StickyBar />
        <Reveal className={styles.head}>
          <div className={styles.text}>
            <h1>{game.title}</h1>
            <p className={styles.genre}>
              {game.players} · {game.systems}
            </p>
            <p className={styles.blurb}>{game.line}</p>
            <dl className={styles.facts}>
              <div>
                <dt>Full price</dt>
                <dd>{money(game.price * 100)}</dd>
              </div>
              <div>
                <dt>Off each brick</dt>
                <dd>{money(game.brickCents)}</dd>
              </div>
              <div>
                <dt>Bricks in the wall</dt>
                <dd>{brickCount(game)}</dd>
              </div>
              <div>
                <dt>Lowest it can go</dt>
                <dd>{money(floorPrice(game))}</dd>
              </div>
              <div>
                <dt>Released</dt>
                <dd>{game.released}</dd>
              </div>
              <div>
                <dt>File</dt>
                <dd>{game.size}</dd>
              </div>
              <div>
                <dt>Languages</dt>
                <dd>{game.languages}</dd>
              </div>
            </dl>
            <p className={styles.usual}>
              The shop&apos;s bat usually gets this wall down to {money(USUAL[game.slug] ?? game.price * 100)}.
            </p>
            <RoundActions />
          </div>
          <div className={styles.stage}>
            <WallBox />
            <PriceNote />
          </div>
        </Reveal>
        <ViewTransition name={`cover-${game.slug}`} share="morph" default="none">
          <Art game={game} eager sizes="(max-width: 900px) 92vw, 44vw" className={styles.cover} />
        </ViewTransition>
      </RoundStage>

      <section id="beats" className={styles.beats} aria-labelledby="beats-title">
        <Reveal className={styles.beatsInner} stagger>
          <h2 id="beats-title">What happens in it</h2>
          <ul>
            {game.about.map((beat) => (
              <li key={beat}>{beat}</li>
            ))}
          </ul>
          <p className={styles.sample}>
            Sample game. The text, prices and dates are made up, and nothing here takes money.
            <Link href="/games/" transitionTypes={["nav-back"]}>
              {" "}
              See all eight games <Icon name="arrow" />
            </Link>
          </p>
        </Reveal>
      </section>
    </>
  </PageShift>
  );
}
