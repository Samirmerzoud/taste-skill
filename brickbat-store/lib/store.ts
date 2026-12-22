"use client";

import { useSyncExternalStore } from "react";
import { getGame, priceAfter, type Game } from "./games";

export const HOLD_HOURS = 24;
export const ROUNDS_PER_DAY = 3;

export type Hold = { cents: number; broken: number; until: number };
export type OrderLine = { slug: string; cents: number; broken: number };
export type Order = { number: string; name: string; email: string; lines: OrderLine[]; at: number };

export type ShopState = {
  /** The best price won for each game, and how long it lasts. */
  holds: Record<string, Hold>;
  rounds: Record<string, { day: string; used: number }>;
  bag: string[];
  order: Order | null;
  sound: boolean;
  slow: boolean;
};

const KEY = "brickbat:1";
const EMPTY: ShopState = { holds: {}, rounds: {}, bag: [], order: null, sound: true, slow: false };

let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): ShopState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<ShopState> | null;
    return saved ? { ...EMPTY, ...saved } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function snapshot(): ShopState {
  if (!loaded) {
    loaded = true;
    state = read();
  }
  return state;
}

function update(change: (current: ShopState) => Partial<ShopState>): void {
  state = { ...snapshot(), ...change(snapshot()) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private windows can refuse storage. The shop still works until the tab closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  const follow = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    state = read();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", follow);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", follow);
  };
}

export function useShop(): ShopState {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** The price someone has won and can still use, if there is one. */
export function heldFor(shop: ShopState, slug: string, now = Date.now()): Hold | null {
  const hold = shop.holds[slug];
  return hold && hold.until > now ? hold : null;
}

export function priceFor(shop: ShopState, game: Game, now = Date.now()): number {
  return heldFor(shop, game.slug, now)?.cents ?? game.price * 100;
}

export function roundsLeft(shop: ShopState, slug: string): number {
  const played = shop.rounds[slug];
  return ROUNDS_PER_DAY - (played?.day === today() ? played.used : 0);
}

/** Uses up one of today's rounds. Called when the first ball is thrown. */
export function spendRound(slug: string): void {
  update((current) => ({
    rounds: { ...current.rounds, [slug]: { day: today(), used: ROUNDS_PER_DAY - roundsLeft(current, slug) + 1 } },
  }));
}

/** Keeps the result if it beats the price already held. */
export function keepResult(slug: string, broken: number): { cents: number; best: number; improved: boolean } {
  const cents = priceAfter(getGame(slug), broken);
  const before = heldFor(snapshot(), slug);
  const improved = broken > 0 && (!before || cents < before.cents);
  if (improved) {
    update((current) => ({
      holds: { ...current.holds, [slug]: { cents, broken, until: Date.now() + HOLD_HOURS * 3_600_000 } },
    }));
  }
  return { cents, best: improved ? cents : (before?.cents ?? cents), improved };
}

export function addToBag(slug: string): void {
  update((current) => (current.bag.includes(slug) ? {} : { bag: [...current.bag, slug] }));
}

export function removeFromBag(slug: string): void {
  update((current) => ({ bag: current.bag.filter((item) => item !== slug) }));
}

export function placeOrder(name: string, email: string): Order {
  const now = Date.now();
  const lines = snapshot().bag.map((slug) => ({
    slug,
    cents: priceFor(snapshot(), getGame(slug), now),
    broken: heldFor(snapshot(), slug, now)?.broken ?? 0,
  }));
  const order: Order = { number: String(now).slice(-6), name, email, lines, at: now };
  update((current) => ({
    order,
    bag: [],
    holds: Object.fromEntries(Object.entries(current.holds).filter(([slug]) => !lines.some((line) => line.slug === slug))),
  }));
  return order;
}

export function setPreference(key: "sound" | "slow", value: boolean): void {
  update(() => ({ [key]: value }));
}

/** Forgets prices, rounds, the bag and the last order. Keeps sound and speed. */
export function startOver(): void {
  update((current) => ({ ...EMPTY, sound: current.sound, slow: current.slow }));
}
