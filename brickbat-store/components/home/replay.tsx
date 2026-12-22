import type { CSSProperties } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { brickCount, getGame, FEATURED } from "@/lib/games";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

type Replay = { price: number; burst: { at: number; count: number }; broken: number; fell: (number | null)[] };

export async function Replay() {
  const replay = JSON.parse(await readFile(path.join(process.cwd(), "data/replay.json"), "utf8")) as Replay;
  const marks = replay.fell.filter((time): time is number => time !== null);
  const last = Math.max(...marks);
  const standing = brickCount(getGame(FEATURED)) - replay.broken;

  return (
    <section id="replay" className={styles.section} aria-labelledby="replay-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="replay-title">One round, drawn out</h2>
          <p>
            This is a computer player taking on the forty eight dollar wall, second by second. Each mark is a brick
            landing, so the crowded moments are when a whole run went down together.
          </p>
        </div>
        <div className={styles.sweep}>
          <ul className={styles.legend}>
            <li>
              <strong>Start</strong>
              <span>116 bricks standing, one ball, thirty seconds on the clock.</span>
            </li>
            <li>
              <strong>During</strong>
              <span>{replay.broken} bricks fell, and {replay.burst.count} of them went down in one second.</span>
            </li>
            <li>
              <strong>The end</strong>
              <span>The clock runs out at {last.toFixed(1)} seconds with {standing} bricks still up.</span>
            </li>
          </ul>
          <div
            className={styles.chart}
            role="img"
            aria-label={`A timeline of one round. ${replay.broken} marks show bricks landing over thirty seconds, with a dense burst around seventeen seconds.`}
          >
            <div className={styles.sweepLine} aria-hidden="true">
              {Array.from({ length: 31 }, (_, i) => (
                <i key={i} className={i % 5 === 0 ? styles.tick : undefined} style={{ "--at": `${(i / 31) * 100}%` } as CSSProperties} />
              ))}
              {marks.map((time, index) => (
                <b
                  key={index}
                  className={time < replay.burst.at + 0.1 ? styles.burst : undefined}
                  style={{ "--at": `${(time / last) * 100}%`, "--row": index % 7 } as CSSProperties}
                />
              ))}
            </div>
            <p className={styles.sweepAxis}>
              <span>0 s</span>
              <span>30 s</span>
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
