import type { CSSProperties } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

type DigitRow = { digit: number; average: number; fallen: number; bricks: number[] };

const WORD = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
type Data = { rounds: number; average: number; digits: DigitRow[] };

export async function Digits() {
  const data = JSON.parse(await readFile(path.join(process.cwd(), "data/digits.json"), "utf8")) as Data;
  const rows = [...data.digits].sort((a, b) => a.digit - b.digit);
  const hardest = rows.reduce((best, row) => (row.average < best.average ? row : best));
  const easiest = rows.reduce((best, row) => (row.average > best.average ? row : best));

  return (
    <section id="digits" className={styles.section} aria-labelledby="digits-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="digits-title">Some digits are easier than others</h2>
          <p>
            Two thousand one hundred and sixty simulated rounds, twenty four at every price from ten to ninety nine
            dollars. Each bar is how often that digit had at least one brick go down before the thirty seconds were
            up.
          </p>
        </div>
        <ul className={styles.bars}>
          {rows.map((row, index) => (
            <li
              key={row.digit}
              className={row.digit === easiest.digit || row.digit === hardest.digit ? styles.mark : undefined}
              style={{ "--i": index } as CSSProperties}
            >
              <span>{row.digit}</span>
              <div className={styles.bar}>
                <i data-grow style={{ "--fill": row.average / 100 } as CSSProperties} />
              </div>
              <b>{row.average}%</b>
            </li>
          ))}
        </ul>
        <p className={styles.aside}>
          The {WORD[easiest.digit]} falls most often, in about two rounds out of three. The {WORD[hardest.digit]}{" "}
          holds out longest, and only goes down about half the time.
        </p>
      </Reveal>
    </section>
  );
}
