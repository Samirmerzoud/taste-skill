"use client";

import type { Game } from "@/lib/games";
import { priceFor, useShop } from "@/lib/store";
import { BrickPrice } from "./brick-price";

/** The wall at this browser's held price, or at the full price when there is none. */
export function PriceWall({ game, className }: { game: Game; className?: string }) {
  const shop = useShop();
  return <BrickPrice cents={priceFor(shop, game)} className={className} />;
}
