import assert from "node:assert/strict";
import { test } from "node:test";
import { layDigit, layPrice } from "../lib/bricks.ts";

test("a full price lays as one wall", () => {
  const wall = layPrice(4800);
  assert.equal(wall.text, "$48");
  assert.equal(wall.bricks.length, 116);
  assert.ok(wall.width > 0);
  assert.ok(wall.height > 0);
});

test("every brick sits inside the wall", () => {
  const wall = layPrice(4800);
  for (const brick of wall.bricks) {
    assert.ok(brick.x >= 0, "left edge");
    assert.ok(brick.y >= 0, "top edge");
    assert.ok(brick.x + brick.w <= wall.width + 1e-6, "right edge");
    assert.ok(brick.y + brick.h <= wall.height + 1e-6, "bottom edge");
    assert.ok(brick.w > 0 && brick.h > 0, "size");
  }
});

test("changing the price changes the wall", () => {
  assert.notDeepEqual(layPrice(4800).bricks, layPrice(4780).bricks);
});

test("the wall never gets cheaper than its price", () => {
  const wall = layPrice(3520);
  assert.equal(wall.text, "$35.20");
  assert.ok(wall.bricks.length > 0);
});

test("each digit lays on its own", () => {
  for (const digit of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const wall = layDigit(digit);
    assert.ok(wall.bricks.length > 0, `digit ${digit}`);
    assert.equal(wall.text, String(digit));
  }
});
