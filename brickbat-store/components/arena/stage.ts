import type { Wall } from "@/lib/bricks";
import type { ArenaSize, Round, RoundEvent } from "@/lib/round";

export type Rect = { x: number; y: number; width: number; height: number };

/** What the camera should fit into `rect`: the price on its own, or the whole field. */
export type View = { fit: "wall" | "arena"; rect: Rect };

/** Anything that can draw a wall and a round. */
export interface Stage {
  resize(width: number, height: number, pixelRatio: number): void;
  setView(view: View, seconds?: number): void;
  setWall(wall: Wall, arena: ArenaSize, entrance?: "placed" | "dropped"): void;
  /** Knocks over whatever is still standing. */
  scatter(): void;
  handle(events: RoundEvent[]): void;
  hover(x: number, y: number): void;
  leave(): void;
  /** Arena x under a point of the canvas, measured along the bat's line. */
  toArenaX(x: number, y: number): number;
  /** Draws one frame. Returns false once nothing is moving. */
  frame(round: Round | null, seconds: number): boolean;
  dispose(): void;
}

export const ease = (t: number) => 1 - (1 - t) ** 4;

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function lerpRect(from: Rect, to: Rect, t: number): Rect {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    width: lerp(from.width, to.width, t),
    height: lerp(from.height, to.height, t),
  };
}
