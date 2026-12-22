import assert from "node:assert/strict";
import { test } from "node:test";
import { money, moneyExact, smallMoney } from "../lib/money.ts";
import { untilText } from "../lib/time.ts";

test("prices show dollars, and cents when there are any", () => {
  assert.equal(money(4800), "$48");
  assert.equal(money(3520), "$35.20");
  assert.equal(money(0), "$0");
});

test("column prices always show cents", () => {
  assert.equal(moneyExact(4800), "$48.00");
  assert.equal(moneyExact(680), "$6.80");
});

test("small amounts read as cents", () => {
  assert.equal(smallMoney(20), "20 cents");
  assert.equal(smallMoney(140), "$1.40");
});

test("a hold reads as a time of day", () => {
  const now = new Date("2026-12-22T10:00:00");
  const later = new Date("2026-12-22T14:05:00").getTime();
  const tomorrow = new Date("2026-12-23T14:05:00").getTime();
  const friday = new Date("2026-12-25T14:05:00").getTime();
  assert.equal(untilText(later, now.getTime()), "14:05 today");
  assert.equal(untilText(tomorrow, now.getTime()), "14:05 tomorrow");
  assert.equal(untilText(friday, now.getTime()), "14:05 on Friday");
});
