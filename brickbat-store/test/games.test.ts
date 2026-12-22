import assert from "node:assert/strict";
import { test } from "node:test";
import { brickCount, FEATURED, floorPrice, getGame, GAMES, priceAfter } from "../lib/games.ts";

test("the shelf holds eight games with unique names", () => {
  assert.equal(GAMES.length, 8);
  assert.equal(new Set(GAMES.map((game) => game.slug)).size, 8);
  assert.equal(new Set(GAMES.map((game) => game.title)).size, 8);
});

test("the featured game exists", () => {
  assert.equal(getGame(FEATURED).slug, FEATURED);
  assert.throws(() => getGame("not-a-game"));
});

test("prices fall in bricks and stop at the floor", () => {
  for (const game of GAMES) {
    const full = game.price * 100;
    assert.equal(priceAfter(game, 0), full);
    const count = brickCount(game);
    assert.ok(count > 50, game.slug);
    const floor = floorPrice(game);
    assert.equal(priceAfter(game, count), floor);
    assert.ok(floor < full, game.slug);
    assert.ok(floor > 0, game.slug);
    // Halfway down the wall is halfway down the price.
    const half = Math.floor(count / 2);
    assert.equal(priceAfter(game, half), full - half * game.brickCents);
  }
});

test("each game carries the fields a page shows", () => {
  for (const game of GAMES) {
    assert.ok(game.title.length > 0);
    assert.ok(game.line.length > 0);
    assert.ok(game.about.length >= 1);
    assert.ok(game.art.alt.length > 0);
    assert.match(game.art.focus, /^\d+% \d+%$/);
    assert.ok(game.brickCents > 0 && game.brickCents < 100);
    assert.ok(game.palette.brick.startsWith("#"));
    assert.ok(game.palette.ground.startsWith("#"));
  }
});
