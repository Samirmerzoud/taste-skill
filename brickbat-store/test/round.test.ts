import assert from "node:assert/strict";
import { test } from "node:test";
import { layPrice } from "../lib/bricks.ts";
import { playOut, ROUND_SECONDS, shopPlayer, TALL_ARENA, WIDE_ARENA } from "../lib/round.ts";

const wall = () => layPrice(4800);

test("the same seed plays out the same round", () => {
  const first = playOut(wall(), WIDE_ARENA, 3);
  const second = playOut(wall(), WIDE_ARENA, 3);
  assert.equal(first.broken, second.broken);
  assert.equal(first.time, second.time);
  assert.equal(first.events.length, second.events.length);
  assert.deepEqual(
    first.balls.map((ball) => [ball.x, ball.y]),
    second.balls.map((ball) => [ball.x, ball.y]),
  );
});

test("a different seed plays a different round", () => {
  const first = playOut(wall(), WIDE_ARENA, 3);
  const other = playOut(wall(), WIDE_ARENA, 4);
  assert.notEqual(first.broken, other.broken);
});

test("a round ends at the clock or with the wall gone", () => {
  const round = playOut(wall(), WIDE_ARENA, 7);
  assert.ok(round.over);
  assert.ok(round.time <= ROUND_SECONDS + 1);
  assert.ok(round.broken >= 0 && round.broken <= 116);
  const end = round.events.find((event) => event.type === "end");
  assert.ok(end, "sends an end event");
});

test("the shop player keeps the ball in play for a while", () => {
  const round = playOut(wall(), WIDE_ARENA, 11, shopPlayer(11));
  const launches = round.events.filter((event) => event.type === "launch").length;
  assert.ok(launches >= 1, "throws at least one ball");
  assert.ok(round.broken > 20, `only broke ${round.broken}`);
});

test("the tall court plays too", () => {
  const round = playOut(wall(), TALL_ARENA, 5);
  assert.ok(round.over);
  assert.ok(round.broken >= 0);
});
