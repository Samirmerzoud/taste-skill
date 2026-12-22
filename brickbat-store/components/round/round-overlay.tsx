"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { Icon } from "@/components/ui/icon";
import type { Game } from "@/lib/games";
import { money } from "@/lib/money";
import { ROUND_SECONDS } from "@/lib/round";
import { untilText } from "@/lib/time";
import type { Phase } from "./round-stage";
import styles from "./round.module.css";

export type Result = { broken: number; bricks: number; cents: number; best: number; improved: boolean };

type Props = {
  game: Game;
  phase: Phase;
  watching: boolean;
  result: Result | null;
  left: number;
  until: number | null;
  slow: boolean;
  sound: boolean;
  /** The price at the moment the clock stopped, written before the sheet opens. */
  stopped: string;
  arenaBoxRef: RefObject<HTMLDivElement | null>;
  resultBoxRef: RefObject<HTMLDivElement | null>;
  clockRef: RefObject<HTMLSpanElement | null>;
  priceRef: RefObject<HTMLSpanElement | null>;
  onSteer: (event: PointerEvent) => void;
  onThrow: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSkip: () => void;
  onLeave: () => void;
  onAgain: () => void;
  onBuy: () => void;
  onSound: () => void;
};

export function RoundOverlay(props: Props) {
  const { phase } = props;
  if (phase === "counting" || phase === "result") return <ResultView {...props} />;
  return <PlayView {...props} />;
}

function PlayView(props: Props) {
  const {
    phase,
    watching,
    slow,
    sound,
    stopped,
    clockRef,
    priceRef,
    arenaBoxRef,
    onSteer,
    onThrow,
    onPause,
    onResume,
    onStop,
    onSkip,
    onLeave,
    onSound,
  } = props;
  const areaRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (phase === "paused") resumeRef.current?.focus();
    else areaRef.current?.focus({ preventScroll: true });
  }, [phase]);

  return (
    <>
      <div
        ref={areaRef}
        className={styles.area}
        tabIndex={0}
        role="application"
        aria-label={
          watching
            ? "The shop is playing this round."
            : "Playing field. Move the bat with the left and right arrow keys. Press Space to throw the ball and P to pause."
        }
        data-phase={phase}
        onPointerMove={watching ? undefined : onSteer}
        onPointerDown={(event) => {
          if (watching) return;
          onSteer(event);
          if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId);
          onThrow();
        }}
      />
      <div className={styles.play}>
        <div className={styles.hud}>
          <p className={styles.clock}>
            <span ref={clockRef} className={styles.digits} aria-hidden="true" />
            <span className={styles.unit}>seconds</span>
            <span className="sr-only">{ROUND_SECONDS} second round</span>
          </p>
          <p className={styles.running}>
            <span ref={priceRef} className={styles.digits} aria-hidden="true" />
          </p>
          <div className={styles.tools}>
            <button type="button" className={styles.tool} aria-pressed={!sound} onClick={onSound}>
              <Icon name={sound ? "sound" : "muted"} />
              <span className="sr-only">Mute the sound</span>
            </button>
            {phase === "ready" ? (
              <button type="button" className={styles.tool} onClick={onLeave}>
                <Icon name="close" />
                <span className="sr-only">Leave the round</span>
              </button>
            ) : (
              <button type="button" className={styles.tool} onClick={onPause} disabled={phase === "paused"}>
                <Icon name="pause" />
                <span className="sr-only">Pause the round</span>
              </button>
            )}
          </div>
        </div>
        <div ref={arenaBoxRef} className={styles.arenaBox} />
        <div className={styles.foot}>
          {phase === "ready" && !watching && (
            <p className={styles.prompt}>
              <strong>Click, tap or press Space to throw.</strong> Move the bat with your mouse, your finger or the arrow
              keys.{slow && " The slower ball is on."}
            </p>
          )}
          {watching && (
            <p className={styles.prompt}>
              The shop is playing this one for you.
              {phase === "playing" && (
                <button type="button" className={styles.link} onClick={onSkip}>
                  Skip to the result
                </button>
              )}
            </p>
          )}
        </div>
      </div>
      {phase === "paused" && (
        <div className={styles.paused}>
          <div className={styles.sheet} role="group" aria-labelledby="paused-title">
            <h2 id="paused-title">Paused at {stopped}</h2>
            <p>The clock has stopped. If you leave now, the bricks you broke still count.</p>
            <div className={styles.row}>
              <button ref={resumeRef} type="button" className="button" onClick={onResume}>
                Keep playing
              </button>
              <button type="button" className="button quiet" onClick={onStop}>
                Stop at {stopped}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ResultView(props: Props) {
  const { game, phase, result, left, until, resultBoxRef, onBuy, onAgain, onLeave } = props;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shown = phase === "result";

  useEffect(() => {
    if (shown) titleRef.current?.focus({ preventScroll: true });
  }, [shown]);

  if (!result) return null;
  const full = game.price * 100;
  const saved = full - result.cents;
  const title =
    result.broken === 0
      ? "No bricks fell this time"
      : result.broken === result.bricks
        ? `You cleared the wall and took off ${money(saved)}`
        : result.improved
          ? `You knocked off ${money(saved)}`
          : `This round reached ${money(result.cents)}`;

  return (
    <div className={styles.result} data-shown={shown}>
      <div ref={resultBoxRef} className={styles.resultBox} />
      <div className={styles.verdict}>
        <h2 ref={titleRef} tabIndex={-1}>
          {title}
        </h2>
        <p>
          {result.broken === 0 && result.best === full && `${game.title} still costs ${money(full)}.`}
          {result.broken > 0 && result.improved && (
            <>
              {result.broken} of {result.bricks} bricks fell. {game.title} now costs you {money(result.best)}
              {until && <>, and we hold that price until {untilText(until)}</>}.
            </>
          )}
          {!result.improved && result.best < full && <>Your earlier price was better, so you keep {money(result.best)}.</>}
        </p>
        <div className={styles.row}>
          <button type="button" className="button" onClick={onBuy} disabled={!shown}>
            Buy for {money(result.best)}
          </button>
          {left > 0 && (
            <button type="button" className="button quiet" onClick={onAgain} disabled={!shown}>
              Play again
            </button>
          )}
          <button type="button" className={styles.link} onClick={onLeave} disabled={!shown}>
            Back to the page
          </button>
        </div>
        <p className={styles.small}>
          {left === 0
            ? "That was your last round for this game today. You get three more tomorrow."
            : `You have ${left === 1 ? "one round" : "two rounds"} left for this game today. Only your best one counts.`}
        </p>
      </div>
    </div>
  );
}
