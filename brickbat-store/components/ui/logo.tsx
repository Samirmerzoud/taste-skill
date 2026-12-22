import styles from "./frame.module.css";
import { Wordmark } from "./wordmark";

/** The mark: a wall of bricks with one knocked out by the ball. One colour, reads at 16px. */
export function Mark({ className }: { className?: string }) {
  const bricks: Array<[number, number]> = [
    [2, 3],
    [12.5, 3],
    [-3, 13],
    [7.5, 13],
    [18, 13],
    [28.5, 13],
    [2, 23],
    [12.5, 23],
    [23, 23],
  ];
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor" role="img" aria-label="Brickbat">
      {bricks.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="9" height="8" rx="1.6" />
      ))}
      <circle cx="27.5" cy="7" r="4.6" />
    </svg>
  );
}

/** Mark beside the wordmark. */
export function Logo() {
  return (
    <span className={styles.logoLockup}>
      <Mark className={styles.logoMark} />
      <Wordmark />
    </span>
  );
}
