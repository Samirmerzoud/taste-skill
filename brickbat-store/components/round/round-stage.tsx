"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { Rect, Stage } from "@/components/arena/stage";
import { layPrice } from "@/lib/bricks";
import { priceAfter, type Game } from "@/lib/games";
import { money, moneyExact } from "@/lib/money";
import {
  createRound,
  ROUND_SECONDS,
  shopPlayer,
  STEP,
  stepRound,
  takeEvents,
  TALL_ARENA,
  throwBall,
  WIDE_ARENA,
  type Player,
  type Round,
} from "@/lib/round";
import { RoundSound } from "@/lib/sound";
import { addToBag, heldFor, keepResult, roundsLeft, setPreference, spendRound, useShop } from "@/lib/store";
import { RoundOverlay, type Result } from "./round-overlay";
import styles from "./round.module.css";

export type Phase = "rest" | "ready" | "playing" | "paused" | "counting" | "result";

type RoundContext = {
  game: Game;
  /** What the visitor would pay right now, in cents. */
  price: number;
  held: boolean;
  until: number | null;
  left: number;
  live: boolean;
  boxRef: RefObject<HTMLDivElement | null>;
  play: (who?: "visitor" | "shop") => void;
  buy: () => void;
};

const Context = createContext<RoundContext | null>(null);

export function useRound(): RoundContext {
  const value = useContext(Context);
  if (!value) throw new Error("useRound needs a RoundStage around it.");
  return value;
}

const KEY_SPEED = 62;
const SLOW = 0.62;
const SHOP_SPEED = 1.5;

/** Software drawing is far too slow for 3D, so those machines get the flat wall. */
function canDraw3D(): boolean {
  const asked = new URLSearchParams(window.location.search).get("wall");
  if (asked) return asked !== "flat";
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

function within(element: Element, frame: Element): Rect {
  const box = element.getBoundingClientRect();
  const outer = frame.getBoundingClientRect();
  return { x: box.left - outer.left, y: box.top - outer.top, width: box.width, height: box.height };
}

/** Writes digit by digit, so a changing price doesn't shake from side to side. */
function writeDigits(element: HTMLElement | null, text: string): void {
  if (!element) return;
  while (element.childElementCount > text.length) element.lastElementChild!.remove();
  while (element.childElementCount < text.length) element.append(document.createElement("span"));
  [...text].forEach((char, index) => {
    const cell = element.children[index] as HTMLElement;
    if (cell.textContent !== char) cell.textContent = char;
    cell.dataset.narrow = String(char === "." || char === ",");
  });
}

export function RoundStage({ game, className, id, children }: { game: Game; className?: string; id?: string; children: ReactNode }) {
  const router = useRouter();
  const shop = useShop();
  const hold = heldFor(shop, game.slug);
  const price = hold?.cents ?? game.price * 100;
  const left = roundsLeft(shop, game.slug);

  const [phase, setPhaseState] = useState<Phase>("rest");
  const [stopped, setStopped] = useState("");
  const [live, setLive] = useState(false);
  const [watching, setWatching] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [news, setNews] = useState("");

  const rootRef = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const arenaBoxRef = useRef<HTMLDivElement>(null);
  const resultBoxRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const priceRef = useRef<HTMLSpanElement>(null);

  const stage = useRef<Stage | null>(null);
  const stageLoad = useRef<Promise<Stage> | null>(null);
  const three = useRef(false);
  const ratio = useRef(1);
  const round = useRef<Round | null>(null);
  const player = useRef<Player | null>(null);
  const target = useRef(0);
  const keys = useRef({ left: false, right: false });
  const loop = useRef(0);
  const lastTime = useRef(0);
  const spare = useRef(0);
  const slowFrames = useRef({ total: 0, count: 0 });
  const phaseNow = useRef<Phase>("rest");
  const still = useRef(false);
  const sound = useRef(new RoundSound());
  const timers = useRef<number[]>([]);
  const settings = useRef({ slow: shop.slow, price });

  useEffect(() => {
    settings.current = { slow: shop.slow, price };
    sound.current.muted = !shop.sound;
  }, [shop.slow, shop.sound, price]);

  const setPhase = useCallback((next: Phase) => {
    phaseNow.current = next;
    setPhaseState(next);
  }, []);

  const later = useCallback((run: () => void, wait: number) => {
    timers.current.push(window.setTimeout(run, wait));
  }, []);

  const fitCanvas = useCallback(() => {
    const field = fieldRef.current;
    if (!field || !stage.current) return;
    stage.current.resize(field.clientWidth, field.clientHeight, ratio.current);
  }, []);

  const finish = useCallback(() => {
    const current = round.current;
    if (!current || phaseNow.current === "counting" || phaseNow.current === "result") return;
    const kept = keepResult(game.slug, current.broken);
    setResult({ broken: current.broken, bricks: current.bricks.length, ...kept });
    setNews("");
    setPhase("counting");
  }, [game.slug, setPhase]);

  const tick = useCallback(
    function tick(now: number) {
      const drawing = stage.current;
      if (!drawing) {
        loop.current = 0;
        return;
      }
      const real = (now - lastTime.current) / 1000;
      const seconds = Math.min(0.08, Math.max(0, real));
      lastTime.current = now;
      const current = round.current;
      const playing = phaseNow.current === "playing" || phaseNow.current === "ready";

      if (current && playing) {
        if (keys.current.left !== keys.current.right) {
          target.current = current.bat.x + (keys.current.left ? -1 : 1) * KEY_SPEED * seconds * 1.6;
        }
        const pace = player.current ? SHOP_SPEED : settings.current.slow ? SLOW : 1;
        spare.current += seconds * pace;
        while (spare.current >= STEP && !current.over) {
          stepRound(current, player.current ? player.current.aim(current) : target.current, player.current ? 70 : 190);
          spare.current -= STEP;
        }
        const events = takeEvents(current);
        if (events.length > 0) {
          drawing.handle(events);
          let fell = false;
          for (const event of events) {
            if (event.type === "break") {
              fell = true;
              sound.current.brick(current.bricks[event.brick]!.row);
              if (current.broken % 20 === 0) setNews(`${moneyExact(priceAfter(game, current.broken))}`);
            } else if (event.type === "bounce" && event.on === "bat") sound.current.bat();
            else if (event.type === "lost") sound.current.lost();
          }
          if (fell) {
            writeDigits(priceRef.current, moneyExact(priceAfter(game, current.broken)));
            priceRef.current?.animate([{ transform: "translateY(-0.09em)" }, { transform: "none" }], { duration: 130, easing: "ease-out" });
          }
        }
        writeDigits(clockRef.current, String(Math.max(0, Math.ceil(ROUND_SECONDS - current.time))));

        // Gives up detail before it gives up speed.
        if (three.current && real < 0.5) {
          const frames = slowFrames.current;
          frames.total += real;
          frames.count++;
          if (frames.count === 40) {
            if (frames.total / 40 > 0.026) {
              if (ratio.current > 1) {
                ratio.current = Math.max(1, ratio.current - 0.5);
                fitCanvas();
              } else (drawing as Stage & { simplify?: () => boolean }).simplify?.();
            }
            slowFrames.current = { total: 0, count: 0 };
          }
        }
        if (current.over) finish();
      }

      const shown = phaseNow.current === "counting" || phaseNow.current === "result" ? null : current;
      const more = drawing.frame(shown, seconds);
      const stop = phaseNow.current === "paused" || (!more && phaseNow.current !== "playing" && phaseNow.current !== "ready");
      loop.current = stop ? 0 : requestAnimationFrame(tick);
    },
    [finish, fitCanvas, game],
  );

  const wake = useCallback(() => {
    if (loop.current) return;
    lastTime.current = performance.now();
    loop.current = requestAnimationFrame(tick);
  }, [tick]);

  const loadStage = useCallback((): Promise<Stage> => {
    stageLoad.current ??= (async () => {
      const canvas = canvasRef.current!;
      still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      three.current = canDraw3D();
      ratio.current = Math.min(2, window.devicePixelRatio || 1);
      if (three.current) {
        try {
          const { ToyStage } = await import("@/components/arena/toy-stage");
          stage.current = new ToyStage(canvas, game.palette, still.current);
          return stage.current;
        } catch {
          three.current = false;
        }
      }
      const { FlatStage } = await import("@/components/arena/flat-stage");
      stage.current = new FlatStage(canvas, game.palette, still.current);
      return stage.current;
    })();
    return stageLoad.current;
  }, [game.palette]);

  const drawRest = useCallback(
    (seconds = 0) => {
      const drawing = stage.current;
      const field = fieldRef.current;
      const box = boxRef.current;
      if (!drawing || !field || !box || phaseNow.current !== "rest") return;
      // The flat wall stands in only when the still picture would show the wrong price.
      const wanted = three.current || settings.current.price !== game.price * 100;
      setLive(wanted);
      if (!wanted) return;
      fitCanvas();
      drawing.setView({ fit: "wall", rect: within(box, field) }, seconds);
      wake();
    },
    [fitCanvas, game.price, wake],
  );

  // Bring the wall to life once the page itself has settled.
  useEffect(() => {
    let cancelled = false;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver) return;
    const begin = () => {
      void Promise.all([loadStage(), document.fonts.ready]).then(([drawing]) => {
        if (cancelled || phaseNow.current !== "rest") return;
        drawing.setWall(layPrice(settings.current.price), WIDE_ARENA);
        drawRest();
      });
    };
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    let handle = 0;
    const queue = () => {
      handle = idle(begin, { timeout: 1500 });
    };
    if (document.readyState === "complete") queue();
    else window.addEventListener("load", queue, { once: true });
    return () => {
      cancelled = true;
      cancel(handle);
      window.removeEventListener("load", queue);
    };
  }, [drawRest, loadStage]);

  // A price won in another tab, or one that has run out, changes the wall too.
  useEffect(() => {
    if (phaseNow.current !== "rest" || !stage.current) return;
    stage.current.setWall(layPrice(price), WIDE_ARENA);
    drawRest();
  }, [price, drawRest]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const settle = () => {
      const drawing = stage.current;
      const field = fieldRef.current;
      if (!drawing || !field) return;
      if (phaseNow.current === "rest") {
        drawRest();
        return;
      }
      fitCanvas();
      const showing = phaseNow.current === "counting" || phaseNow.current === "result";
      const box = showing ? resultBoxRef.current : arenaBoxRef.current;
      if (box) drawing.setView({ fit: showing ? "wall" : "arena", rect: within(box, field) });
      if (phaseNow.current === "paused") drawing.frame(round.current, 0);
      else wake();
    };
    const observer = new ResizeObserver(settle);
    observer.observe(root);
    window.addEventListener("resize", settle);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", settle);
    };
  }, [drawRest, fitCanvas, wake]);

  useEffect(() => {
    const noise = sound.current;
    const waiting = timers.current;
    return () => {
      cancelAnimationFrame(loop.current);
      loop.current = 0;
      for (const timer of waiting) window.clearTimeout(timer);
      stage.current?.dispose();
      stage.current = null;
      stageLoad.current = null;
      noise.close();
      document.documentElement.classList.remove("held");
    };
  }, []);

  const leave = useCallback(() => {
    const field = fieldRef.current;
    const root = rootRef.current;
    const drawing = stage.current;
    if (!field || phaseNow.current === "rest") return;
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current.length = 0;
    const shown = phaseNow.current === "result" ? resultBoxRef.current : arenaBoxRef.current;
    const from = shown && root ? within(shown, root) : null;
    round.current = null;
    player.current = null;
    keys.current = { left: false, right: false };
    field.close();
    document.documentElement.classList.remove("held");
    setPhase("rest");
    setWatching(false);
    if (!drawing) return;
    drawing.setWall(layPrice(settings.current.price), WIDE_ARENA);
    fitCanvas();
    if (from) drawing.setView({ fit: "wall", rect: from });
    drawRest(0.7);
  }, [drawRest, fitCanvas, setPhase]);

  const throwFirst = useCallback(() => {
    const current = round.current;
    if (!current || phaseNow.current !== "ready") return;
    spendRound(game.slug);
    throwBall(current);
    setNews("The round has started.");
    setPhase("playing");
    wake();
  }, [game.slug, setPhase, wake]);

  const play = useCallback(
    (who: "visitor" | "shop" = "visitor") => {
      const field = fieldRef.current;
      const box = boxRef.current;
      if (!field || !box || field.open) return;
      sound.current.wake();
      void loadStage().then((drawing) => {
        if (field.open) return;
        const from = box.getBoundingClientRect();
        const arena = window.innerWidth > window.innerHeight ? WIDE_ARENA : TALL_ARENA;
        const wall = layPrice(game.price * 100);
        const seed = Date.now() % 1_000_000;
        round.current = createRound(wall, arena, seed);
        player.current = who === "shop" ? shopPlayer(seed) : null;
        target.current = arena.width / 2;
        spare.current = 0;
        slowFrames.current = { total: 0, count: 0 };
        setWatching(who === "shop");
        setResult(null);
        setLive(true);
        field.showModal();
        document.documentElement.classList.add("held");
        setPhase("ready");
        drawing.setWall(wall, arena);
        fitCanvas();
        drawing.setView({ fit: "wall", rect: { x: from.x, y: from.y, width: from.width, height: from.height } });
      });
    },
    [fitCanvas, game.price, loadStage, setPhase],
  );

  // The boxes the camera aims at exist only after React has drawn them.
  useLayoutEffect(() => {
    const drawing = stage.current;
    const field = fieldRef.current;
    if (!drawing || !field) return;

    if (phase === "ready") {
      writeDigits(clockRef.current, String(ROUND_SECONDS));
      writeDigits(priceRef.current, moneyExact(game.price * 100));
      if (arenaBoxRef.current) drawing.setView({ fit: "arena", rect: within(arenaBoxRef.current, field) }, 0.85);
      wake();
      if (player.current) {
        if (still.current) {
          const current = round.current!;
          spendRound(game.slug);
          throwBall(current);
          while (!current.over) stepRound(current, player.current.aim(current), 70);
          finish();
        } else later(throwFirst, 1000);
      }
    }

    if (phase === "counting" && result) {
      const arena = round.current?.arena ?? WIDE_ARENA;
      const wait = still.current ? 0 : 620;
      const land = still.current ? 0 : 1250;
      drawing.scatter();
      wake();
      later(() => {
        drawing.setWall(layPrice(result.best), arena, "dropped");
        if (resultBoxRef.current) drawing.setView({ fit: "wall", rect: within(resultBoxRef.current, field) }, 0.7);
        for (let i = 0; i < 6; i++) later(() => sound.current.land(), 480 + i * 85);
        wake();
      }, wait);
      later(() => {
        sound.current.done();
        setPhase("result");
      }, wait + land);
    }
  }, [phase, result, finish, game, later, setPhase, throwFirst, wake]);

  const pause = useCallback(() => {
    if (phaseNow.current !== "playing") return;
    setStopped(money(priceAfter(game, round.current?.broken ?? 0)));
    setPhase("paused");
  }, [game, setPhase]);

  const resume = useCallback(() => {
    if (phaseNow.current !== "paused") return;
    setPhase("playing");
    wake();
  }, [setPhase, wake]);

  const skip = useCallback(() => {
    const current = round.current;
    if (!current || !player.current || phaseNow.current !== "playing") return;
    while (!current.over) stepRound(current, player.current.aim(current), 70);
    finish();
  }, [finish]);

  useEffect(() => {
    const hide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", pause);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
    };
  }, [pause]);

  const buy = useCallback(() => {
    addToBag(game.slug);
    if (fieldRef.current?.open) {
      fieldRef.current.close();
      document.documentElement.classList.remove("held");
    }
    router.push("/bag/");
  }, [game.slug, router]);

  const onKey = (event: KeyboardEvent) => {
    const pressed = event.type === "keydown";
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") keys.current.left = pressed;
    else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") keys.current.right = pressed;
    else if (pressed && (event.key === "p" || event.key === "P")) {
      if (phaseNow.current === "paused") resume();
      else pause();
    } else if (pressed && event.key === " " && !(event.target instanceof HTMLButtonElement)) throwFirst();
    else return;
    event.preventDefault();
  };

  const steer = (event: PointerEvent) => {
    if (stage.current) target.current = stage.current.toArenaX(event.clientX, event.clientY);
  };

  const value = useMemo<RoundContext>(
    () => ({ game, price, held: hold !== null, until: hold?.until ?? null, left, live, boxRef, play, buy }),
    [game, price, hold, left, live, play, buy],
  );

  const { palette } = game;
  const colours = {
    "--ground": palette.ground,
    "--ink": palette.ink,
    "--brick": palette.brick,
    "--button": palette.button,
    "--on-button": palette.onButton,
    colorScheme: palette.scheme,
  } as CSSProperties;

  return (
    <Context.Provider value={value}>
      <section
        ref={rootRef}
        id={id}
        className={[styles.root, className].filter(Boolean).join(" ")}
        style={colours}
        data-scheme={palette.scheme}
        onPointerMove={(event) => {
          if (phase !== "rest" || !live || event.pointerType !== "mouse" || !rootRef.current || !stage.current) return;
          const outer = rootRef.current.getBoundingClientRect();
          stage.current.hover(event.clientX - outer.left, event.clientY - outer.top);
          wake();
        }}
        onPointerLeave={() => {
          stage.current?.leave();
          if (live && phase === "rest") wake();
        }}
      >
        {children}
        <dialog
          ref={fieldRef}
          className={styles.field}
          aria-label={`A round for ${game.title}`}
          onCancel={(event) => {
            event.preventDefault();
            if (phase === "playing") pause();
            else if (phase === "paused") resume();
            else if (phase === "ready" || phase === "result") leave();
          }}
          onClose={() => {
            // Some browsers close a dialog on a second Escape whatever the page says.
            if (phaseNow.current === "playing" || phaseNow.current === "paused") {
              keepResult(game.slug, round.current?.broken ?? 0);
            }
            leave();
          }}
          onKeyDown={onKey}
          onKeyUp={onKey}
        >
          <canvas ref={canvasRef} className={styles.canvas} data-live={live} aria-hidden="true" />
          {phase !== "rest" && (
            <RoundOverlay
              game={game}
              phase={phase}
              watching={watching}
              result={result}
              left={left}
              until={hold?.until ?? null}
              slow={shop.slow}
              sound={shop.sound}
              arenaBoxRef={arenaBoxRef}
              resultBoxRef={resultBoxRef}
              clockRef={clockRef}
              priceRef={priceRef}
              stopped={stopped}
              onSteer={steer}
              onThrow={throwFirst}
              onPause={pause}
              onResume={resume}
              onStop={finish}
              onSkip={skip}
              onLeave={leave}
              onAgain={() => {
                leave();
                later(() => play(), 60);
              }}
              onBuy={buy}
              onSound={() => {
                setPreference("sound", !shop.sound);
                sound.current.muted = shop.sound;
                if (!shop.sound) sound.current.wake();
              }}
            />
          )}
          <p className="sr-only" role="status">
            {news}
          </p>
        </dialog>
      </section>
    </Context.Provider>
  );
}
