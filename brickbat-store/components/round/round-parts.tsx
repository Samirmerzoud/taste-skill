"use client";

import { money, smallMoney } from "@/lib/money";
import { brickCount, floorPrice } from "@/lib/games";
import { untilText } from "@/lib/time";
import { useRound } from "./round-stage";
import styles from "./round.module.css";

/** The price in bricks. A still picture first, swapped for the live wall when it is ready. */
export function WallBox() {
  const { game, boxRef, live, price } = useRound();
  const full = game.price * 100;
  return (
    <div className={styles.wallWrap}>
      <div className={styles.wallArea}>
        <div ref={boxRef} className={styles.box}>
        {/* The frame is larger than the wall so the shadows have room. */}
        <picture className={styles.still} data-live={live}>
          <source media="(max-width: 640px)" srcSet={`/walls/${game.slug}-small.webp`} />
          <img
            src={`/walls/${game.slug}.webp`}
            alt={`${money(game.price * 100)}, spelled out in ${brickCount(game)} toy bricks.`}
            width={2160}
            height={688}
            fetchPriority="high"
          />
          </picture>
        </div>
      </div>
      {price !== full && !live && (
        <p className={styles.stillNote}>The wall at the full price. Yours sits lower.</p>
      )}
    </div>
  );
}

export function PriceNote() {
  const { game, price, held, until } = useRound();
  if (held && until) {
    return (
      <p>
        You brought this down to {money(price)}. It stays yours until {untilText(until)}. The full price is{" "}
        {money(game.price * 100)}.
      </p>
    );
  }
  return (
    <p>
      Full price {money(game.price * 100)}. Every brick you break takes off {smallMoney(game.brickCents)}, down to{" "}
      {money(floorPrice(game))}.
    </p>
  );
}

export function RoundActions() {
  const { price, held, left, play, buy } = useRound();
  return (
    <div className={styles.actions}>
      <div className={styles.row}>
        <span className={styles.pips} aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <i key={index} data-on={index < left || undefined} />
          ))}
        </span>
        <span className="sr-only">
          {left} of today&apos;s three rounds left for this game
        </span>
        {held ? (
          <>
            <button type="button" className="button" onClick={buy}>
              Buy for {money(price)}
            </button>
            {left > 0 && (
              <button type="button" className="button quiet" onClick={() => play()}>
                Play again
              </button>
            )}
          </>
        ) : (
          <>
            {left > 0 && (
              <button type="button" className="button" onClick={() => play()}>
                Play this price
              </button>
            )}
            <button type="button" className={left > 0 ? "button quiet" : "button"} onClick={buy}>
              Buy at {money(price)}
            </button>
          </>
        )}
      </div>
      {left > 0 ? (
        <button type="button" className={styles.link} onClick={() => play("shop")}>
          Let the shop play it for you
        </button>
      ) : (
        <p className={styles.small}>You have used today&rsquo;s three rounds for this game.</p>
      )}
    </div>
  );
}

/** Phone-only shortcut to the price and the one action that matters. */
export function StickyBar() {
  const { price, held, play, buy } = useRound();
  return (
    <div className="stickyBar">
      <b>{money(price)}</b>
      {held ? (
        <button type="button" className="button" onClick={buy}>
          Buy for {money(price)}
        </button>
      ) : (
        <button type="button" className="button" onClick={() => play()}>
          Play this price
        </button>
      )}
    </div>
  );
}
