import type { Metadata } from "next";
import { PageShift } from "@/components/ui/page-shift";
import Link from "next/link";
import { FEATURED, getGame } from "@/lib/games";
import styles from "./how.module.css";
import { Reveal } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "How to play a round",
  description: "The clock, the balls, the controls and the floor: how a thirty second round at Brickbat works.",
};

const CONTROLS: [string, string][] = [
  ["Mouse", "Move the pointer and the bat follows it."],
  ["Touch", "Drag anywhere on the wall. The bat is under your finger."],
  ["Arrow keys or A and D", "Slide the bat left and right."],
  ["Space or Enter", "Pause and carry on."],
  ["Escape", "Pause the round while it runs. The pause screen carries on, or leaves."],
];

export default function HowPage() {
  const game = getGame(FEATURED);
  return (
  <PageShift>
    <section id="how" className={styles.how} aria-labelledby="how-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h1 id="how-title">How to play a round</h1>
          <p>
            Thirty seconds, one ball, and a wall of {game.title}&apos;s price standing in front of you. Everything
            below is what the round does, in order.
          </p>
        </div>

        <ol className={styles.steps}>
          <li>
            <strong>The wall is the price</strong>
            <span>
              On the forty eight dollar wall there are a hundred and sixteen bricks, and each one is worth {moneyText(game)}. Break
              them and the price falls with them.
            </span>
          </li>
          <li>
            <strong>Keep the ball moving</strong>
            <span>The bat turns the ball. Corners are safe for a while, then they are not.</span>
          </li>
          <li>
            <strong>Fourteen bricks, another ball</strong>
            <span>Every fourteen bricks broken adds a ball, up to three in the air at once.</span>
          </li>
          <li>
            <strong>Losing a ball costs time</strong>
            <span>The round carries on, one ball comes back, and six tenths of a second comes off the clock. Losing every ball
              ends the round early.</span>
          </li>
          <li>
            <strong>Stop when the clock stops</strong>
            <span>At zero seconds the round is over, or earlier if the last brick falls. Whatever is still standing
              stays on the price.</span>
          </li>
          <li>
            <strong>The floor</strong>
            <span>The shop never sells below the floor, however many bricks come down. On this wall the floor is
              twenty four dollars and eighty cents.</span>
          </li>
          <li>
            <strong>Your best price holds</strong>
            <span>Only the best of your three daily rounds counts, and it stands for twenty four hours.</span>
          </li>
        </ol>

        <div className={styles.controls}>
          <h2>Controls</h2>
          <table>
            <caption className="sr-only">What each input does during a round</caption>
            <thead>
              <tr>
                <th scope="col">Input</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {CONTROLS.map(([input, does]) => (
                <tr key={input}>
                  <th scope="row">{input}</th>
                  <td>{does}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className={styles.link}>
          <Link className="button" href={`/games/${game.slug}/`}>
            Play {game.title}
          </Link>
          <Link className="button quiet" href="/#questions">
            Questions
          </Link>
        </p>
      </Reveal>
    </section>
  </PageShift>
  );
}

function moneyText(game: { brickCents: number }) {
  if (game.brickCents < 100) return `${game.brickCents} cents`;
  const dollars = Math.floor(game.brickCents / 100);
  const cents = game.brickCents % 100;
  return cents === 0 ? `${dollars} dollars` : `${dollars} dollars and ${cents} cents`;
}
