/**
 * The rules of a round, with no drawing and no browser in them.
 *
 * The same seed and the same bat movements always give the same result, so a
 * round can be tested here, replayed on a server, or watched by the shop.
 */

import type { Brick, Wall } from "./bricks.ts";

export const ROUND_SECONDS = 30;
export const STEP = 1 / 120;
export const BALL_RADIUS = 0.62;
export const BAT_WIDTH = 7;
export const BAT_HEIGHT = 1;
export const BRICKS_PER_EXTRA_BALL = 14;
export const MAX_BALLS = 3;

const RELAUNCH_SECONDS = 0.6;
const LOOSE_CHUNK = 2;
const STEEPEST = Math.PI / 3;

export type ArenaSize = {
  width: number;
  height: number;
  /** Distance from the top rail to the top of the wall. */
  wallTop: number;
};

export const WIDE_ARENA: ArenaSize = { width: 46, height: 30.5, wallTop: 3.6 };
export const TALL_ARENA: ArenaSize = { width: 41, height: 47, wallTop: 4.6 };

export type Ball = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds left on the bat before the ball goes. Infinity waits for the player. */
  held: number;
};

export type RoundEvent =
  | { type: "break"; brick: number; ball: number; vx: number; vy: number; loose: boolean }
  | { type: "bounce"; ball: number; on: "bat" | "rail"; x: number; y: number }
  | { type: "launch"; ball: number }
  | { type: "extra"; ball: number }
  | { type: "lost"; ball: number }
  | { type: "end"; reason: "time" | "cleared" };

export type Round = {
  arena: ArenaSize;
  /** Bricks moved into arena coordinates. */
  bricks: Brick[];
  alive: boolean[];
  neighbours: number[][];
  broken: number;
  time: number;
  running: boolean;
  over: boolean;
  balls: Ball[];
  nextBall: number;
  bat: { x: number; y: number };
  random: () => number;
  events: RoundEvent[];
};

/** Small seeded generator (mulberry32), good enough for launch angles. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findNeighbours(bricks: Brick[]): number[][] {
  const slack = 0.05;
  return bricks.map((a, i) => {
    const touching: number[] = [];
    bricks.forEach((b, j) => {
      if (i === j) return;
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const sideBySide = overlapX > -slack && overlapY > a.h * 0.3;
      const stacked = overlapY > -slack && overlapX > 0.3;
      if (sideBySide || stacked) touching.push(j);
    });
    return touching;
  });
}

/**
 * Ball speed in units per second. The tall arena is faster because the ball has
 * further to travel; the exponent keeps the usual result the same in both.
 */
export function ballSpeed(arena: ArenaSize, wallHeight: number, time: number): number {
  const drop = arena.height - arena.wallTop - wallHeight - 3;
  return 21 * (drop / 11.3) ** 0.62 * (1 + (0.22 * time) / ROUND_SECONDS);
}

export function createRound(wall: Wall, arena: ArenaSize, seed: number): Round {
  const offsetX = (arena.width - wall.width) / 2;
  const bricks = wall.bricks.map((brick) => ({
    ...brick,
    x: brick.x + offsetX,
    y: brick.y + arena.wallTop,
  }));
  const round: Round = {
    arena,
    bricks,
    alive: bricks.map(() => true),
    neighbours: findNeighbours(bricks),
    broken: 0,
    time: 0,
    running: false,
    over: false,
    balls: [],
    nextBall: 0,
    bat: { x: arena.width / 2, y: arena.height - 2.4 },
    random: seeded(seed),
    events: [],
  };
  addBall(round, Infinity);
  return round;
}

function addBall(round: Round, held: number): Ball {
  const ball: Ball = {
    id: round.nextBall++,
    x: round.bat.x,
    y: round.bat.y - BALL_RADIUS,
    vx: 0,
    vy: 0,
    held,
  };
  round.balls.push(ball);
  return ball;
}

function wallHeight(round: Round): number {
  let bottom = 0;
  for (const brick of round.bricks) bottom = Math.max(bottom, brick.y + brick.h);
  return bottom - round.arena.wallTop;
}

function launch(round: Round, ball: Ball): void {
  const angle = (round.random() * 0.7 + 0.18) * (round.random() < 0.5 ? -1 : 1);
  const speed = ballSpeed(round.arena, wallHeight(round), round.time);
  ball.held = 0;
  ball.vx = Math.sin(angle) * speed;
  ball.vy = -Math.cos(angle) * speed;
  round.events.push({ type: "launch", ball: ball.id });
}

/** Sends off any ball that is waiting for the player, and starts the clock. */
export function throwBall(round: Round): void {
  if (round.over) return;
  round.running = true;
  for (const ball of round.balls) if (ball.held > 0) launch(round, ball);
}

function breakBrick(round: Round, index: number, ball: Ball, loose: boolean): void {
  round.alive[index] = false;
  round.broken++;
  round.events.push({ type: "break", brick: index, ball: ball.id, vx: ball.vx, vy: ball.vy, loose });
  if (round.broken % BRICKS_PER_EXTRA_BALL === 0 && round.balls.length < MAX_BALLS) {
    const extra = addBall(round, 0.25);
    round.events.push({ type: "extra", ball: extra.id });
  }
}

/** A brick or a pair with nothing left to hold on to comes off as well. */
function dropLooseChunks(round: Round, around: number, ball: Ball): void {
  for (const start of round.neighbours[around]!) {
    if (!round.alive[start]) continue;
    const chunk = [start];
    for (let i = 0; i < chunk.length && chunk.length <= LOOSE_CHUNK; i++) {
      for (const next of round.neighbours[chunk[i]!]!) {
        if (round.alive[next] && !chunk.includes(next)) chunk.push(next);
      }
    }
    if (chunk.length <= LOOSE_CHUNK) for (const index of chunk) breakBrick(round, index, ball, true);
  }
}

function hitBricks(round: Round, ball: Ball): void {
  let best = -1;
  let bestDistance = BALL_RADIUS * BALL_RADIUS;
  let normalX = 0;
  let normalY = 0;
  for (let i = 0; i < round.bricks.length; i++) {
    if (!round.alive[i]) continue;
    const brick = round.bricks[i]!;
    const nearX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
    const nearY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));
    const dx = ball.x - nearX;
    const dy = ball.y - nearY;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
      normalX = dx;
      normalY = dy;
    }
  }
  if (best < 0) return;

  const length = Math.hypot(normalX, normalY);
  if (length > 1e-6) {
    normalX /= length;
    normalY /= length;
  } else {
    normalX = 0;
    normalY = ball.vy > 0 ? -1 : 1;
  }
  const into = ball.vx * normalX + ball.vy * normalY;
  if (into < 0) {
    ball.vx -= 2 * into * normalX;
    ball.vy -= 2 * into * normalY;
  }
  const push = BALL_RADIUS - length;
  ball.x += normalX * push;
  ball.y += normalY * push;
  breakBrick(round, best, ball, false);
  dropLooseChunks(round, best, ball);
}

function keepLively(ball: Ball, speed: number): void {
  const least = speed * 0.3;
  if (Math.abs(ball.vy) < least) ball.vy = ball.vy < 0 ? -least : least;
  const scale = speed / Math.hypot(ball.vx, ball.vy);
  ball.vx *= scale;
  ball.vy *= scale;
}

/** Moves the round on by one fixed step. `target` is where the bat should go. */
export function stepRound(round: Round, target: number, batSpeed = 190): void {
  if (round.over) return;
  const { arena, bat } = round;
  const half = BAT_WIDTH / 2;
  const wanted = Math.max(half, Math.min(arena.width - half, target));
  const reach = batSpeed * STEP;
  bat.x += Math.max(-reach, Math.min(reach, wanted - bat.x));

  if (round.running) round.time += STEP;
  const speed = ballSpeed(arena, wallHeight(round), round.time);

  for (const ball of [...round.balls]) {
    if (ball.held > 0) {
      ball.x = bat.x;
      ball.y = bat.y - BALL_RADIUS;
      if (Number.isFinite(ball.held)) {
        ball.held -= STEP;
        if (ball.held <= 0) launch(round, ball);
      }
      continue;
    }

    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;

    if (ball.x < BALL_RADIUS || ball.x > arena.width - BALL_RADIUS) {
      ball.vx = ball.x < BALL_RADIUS ? Math.abs(ball.vx) : -Math.abs(ball.vx);
      ball.x = Math.max(BALL_RADIUS, Math.min(arena.width - BALL_RADIUS, ball.x));
      round.events.push({ type: "bounce", ball: ball.id, on: "rail", x: ball.x, y: ball.y });
    }
    if (ball.y < BALL_RADIUS) {
      ball.vy = Math.abs(ball.vy);
      ball.y = BALL_RADIUS;
      round.events.push({ type: "bounce", ball: ball.id, on: "rail", x: ball.x, y: ball.y });
    }

    hitBricks(round, ball);

    const overBat = Math.abs(ball.x - bat.x) < half + BALL_RADIUS * 0.8;
    const atBat = ball.y + BALL_RADIUS >= bat.y && ball.y < bat.y + BAT_HEIGHT;
    if (ball.vy > 0 && overBat && atBat) {
      const offset = Math.max(-1, Math.min(1, (ball.x - bat.x) / half));
      const angle = offset * STEEPEST + (round.random() - 0.5) * 0.16;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      ball.y = bat.y - BALL_RADIUS;
      round.events.push({ type: "bounce", ball: ball.id, on: "bat", x: ball.x, y: ball.y });
    }

    keepLively(ball, speed);

    if (ball.y > arena.height + 2) {
      round.balls.splice(round.balls.indexOf(ball), 1);
      round.events.push({ type: "lost", ball: ball.id });
      if (round.balls.length === 0) addBall(round, RELAUNCH_SECONDS);
    }
  }

  const cleared = round.broken === round.bricks.length;
  if (cleared || round.time >= ROUND_SECONDS) {
    round.over = true;
    round.running = false;
    round.events.push({ type: "end", reason: cleared ? "cleared" : "time" });
  }
}

/** Takes the events since the last call. */
export function takeEvents(round: Round): RoundEvent[] {
  const events = round.events;
  round.events = [];
  return events;
}

/** Where a falling ball will cross the bat, counting bounces off the side rails. */
function landingPoint(round: Round, ball: Ball): number {
  const time = (round.bat.y - BALL_RADIUS - ball.y) / ball.vy;
  const low = BALL_RADIUS;
  const span = round.arena.width - BALL_RADIUS * 2;
  let x = (ball.x + ball.vx * time - low) % (span * 2);
  if (x < 0) x += span * 2;
  return low + (x > span ? span * 2 - x : x);
}

export type Player = { aim: (round: Round) => number };

/**
 * The bat the shop plays with. `slip` is how far off it lands, in units: 0 never
 * misses, 2.6 plays like someone who has done this a few times.
 */
export function shopPlayer(seed: number, slip = 2.6): Player {
  const random = seeded(seed ^ 0x9e3779b9);
  let watching = -1;
  let rising = true;
  let offset = 0;
  let target = 0;
  return {
    aim(round) {
      const falling = round.balls
        .filter((ball) => ball.held <= 0 && ball.vy > 0)
        .sort((a, b) => (round.bat.y - a.y) / a.vy - (round.bat.y - b.y) / b.vy)[0];
      if (!falling) {
        rising = true;
        return target || round.bat.x;
      }
      if (rising || falling.id !== watching) {
        watching = falling.id;
        rising = false;
        offset = (random() + random() + random() - 1.5) * 2 * slip;
      }
      target = landingPoint(round, falling) + offset;
      return target;
    },
  };
}

/** Plays a whole round without drawing it. */
export function playOut(wall: Wall, arena: ArenaSize, seed: number, player = shopPlayer(seed)): Round {
  const round = createRound(wall, arena, seed);
  throwBall(round);
  while (!round.over) stepRound(round, player.aim(round), 70);
  return round;
}
