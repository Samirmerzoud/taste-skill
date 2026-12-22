// Plays thousands of rounds with the shop's bat and saves what happened.
// Usage: npm run measure
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { layDigit, layPrice } from "../lib/bricks.ts";
import { FEATURED, GAMES, getGame, priceAfter } from "../lib/games.ts";
import { createRound, playOut, shopPlayer, stepRound, takeEvents, throwBall, WIDE_ARENA } from "../lib/round.ts";

const data = join(import.meta.dirname, "../data");
const ROUNDS_PER_PRICE = 24;

// 1. Which digits come down easiest, and which bricks in them go first.
const tally = Array.from({ length: 10 }, (_, digit) => ({
  seen: 0,
  fell: layDigit(digit).bricks.map(() => 0),
}));
let rounds = 0;
let share = 0;
for (let dollars = 10; dollars <= 99; dollars++) {
  const wall = layPrice(dollars * 100);
  for (let n = 0; n < ROUNDS_PER_PRICE; n++) {
    const round = playOut(wall, WIDE_ARENA, dollars * 1000 + n);
    rounds++;
    share += round.broken / wall.bricks.length;
    [...String(dollars)].forEach((char, position) => {
      const entry = tally[Number(char)]!;
      entry.seen++;
      let index = 0;
      wall.bricks.forEach((brick, i) => {
        if (brick.glyph !== position + 1) return;
        if (!round.alive[i]) entry.fell[index]!++;
        index++;
      });
    });
  }
}
const digits = tally.map((entry, digit) => {
  const bricks = entry.fell.map((count) => Math.round((count / entry.seen) * 100));
  const fallen = entry.fell.reduce((sum, count) => sum + count, 0) / entry.seen;
  return { digit, average: Math.round((fallen / bricks.length) * 100), fallen: Math.round(fallen), bricks };
});
writeFileSync(join(data, "digits.json"), JSON.stringify({ rounds, average: Math.round((share / rounds) * 100), digits }) + "\n");

// 2. What the shop's bat usually gets each game down to.
const usual: Record<string, number> = {};
for (const game of GAMES) {
  const wall = layPrice(game.price * 100);
  let broken = 0;
  for (let n = 0; n < 200; n++) broken += playOut(wall, WIDE_ARENA, 7000 + n).broken;
  usual[game.slug] = Math.round(priceAfter(game, broken / 200) / 10) * 10;
}
writeFileSync(join(data, "usual.json"), JSON.stringify(usual) + "\n");

// 3. One round, start to finish, for the drawing on the home page.
const wall = layPrice(getGame(FEATURED).price * 100);
type Path = Array<[time: number, x: number, y: number]>;
function record(seed: number) {
  const round = createRound(wall, WIDE_ARENA, seed);
  const player = shopPlayer(seed);
  const paths = new Map<number, Path>();
  const heading = new Map<number, string>();
  const fell: Array<number | null> = wall.bricks.map(() => null);
  let over: number | null = null;
  const mark = (id: number, x: number, y: number) => {
    const path = paths.get(id) ?? [];
    path.push([+round.time.toFixed(3), +x.toFixed(2), +y.toFixed(2)]);
    paths.set(id, path);
  };
  throwBall(round);
  while (!round.over) {
    stepRound(round, player.aim(round), 70);
    for (const event of takeEvents(round)) {
      if (event.type === "break") fell[event.brick] = +round.time.toFixed(3);
      if (event.type === "launch") heading.delete(event.ball);
    }
    for (const ball of round.balls) {
      if (ball.held > 0) continue;
      const now = `${ball.vx > 0}${ball.vy > 0}${(ball.vx / ball.vy).toFixed(2)}`;
      if (heading.get(ball.id) !== now) mark(ball.id, ball.x, ball.y);
      heading.set(ball.id, now);
      if (over === null && ball.y < WIDE_ARENA.wallTop - 0.8) over = +round.time.toFixed(2);
    }
  }
  for (const ball of round.balls) if (ball.held <= 0) mark(ball.id, ball.x, ball.y);
  return { seed, broken: round.broken, over, fell, paths: [...paths.values()] };
}

let best: { score: number; take: ReturnType<typeof record>; burst: { at: number; count: number } } | null = null;
for (let seed = 1; seed <= 500; seed++) {
  const take = record(seed);
  const times = take.fell.filter((time): time is number => time !== null).sort((a, b) => a - b);
  let burst = { at: 0, count: 0 };
  for (const at of times) {
    const count = times.filter((time) => time >= at && time < at + 3).length;
    if (count > burst.count) burst = { at, count };
  }
  const part = take.broken / wall.bricks.length;
  // A typical result, a slow start, and one good run somewhere in the middle.
  if (part < 0.5 || part > 0.6 || burst.at < 9 || burst.at > 20 || take.over === null) continue;
  const score = burst.count - Math.abs(part - 0.55) * 40 - take.paths.length * 0.2;
  if (!best || score > best.score) best = { score, take, burst };
}
if (!best) throw new Error("No round fits. Widen the search.");
const replay = { price: getGame(FEATURED).price, burst: best.burst, ...best.take };
writeFileSync(join(data, "replay.json"), JSON.stringify(replay) + "\n");
console.log(`${rounds} rounds, average ${Math.round((share / rounds) * 100)}% of the wall.`);
console.log(digits.map((entry) => `${entry.digit}: ${entry.average}% (${entry.fallen} of ${entry.bricks.length})`).join("  "));
console.log(usual);
console.log(`Replay seed ${replay.seed}: ${replay.broken} bricks, burst of ${best.burst.count} at ${best.burst.at}s, over the wall at ${replay.over}s, ${replay.paths.length} balls.`);
