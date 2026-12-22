import type { Brick, Wall } from "@/lib/bricks";
import type { Palette } from "@/lib/games";
import {
  BALL_RADIUS,
  BAT_HEIGHT,
  BAT_WIDTH,
  seeded,
  type ArenaSize,
  type Round,
  type RoundEvent,
} from "@/lib/round";
import { ease, lerp, lerpRect, type Stage, type View } from "./stage";

const FACE = 0.62;
const SQUASH = 0.92;

type Chip = { brick: Brick; shade: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: number; spin: number; clock: number; state: "home" | "waiting" | "dropping" | "flying" | "gone" };

function mix(hex: string, other: string, amount: number): string {
  const read = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  const a = read(hex);
  const b = read(other);
  return `rgb(${a.map((value, i) => Math.round(lerp(value, b[i]!, amount))).join(" ")})`;
}

/**
 * The same wall drawn with plain 2D canvas, for machines where 3D graphics are
 * missing or run without a graphics card.
 */
export class FlatStage implements Stage {
  private context: CanvasRenderingContext2D;
  private chips: Chip[] = [];
  private random = seeded(48);
  private arena: ArenaSize = { width: 46, height: 30, wallTop: 3 };
  private wall = { x: 0, y: 0, width: 1, height: 1 };
  private view: View = { fit: "wall", rect: { x: 0, y: 0, width: 1, height: 1 } };
  private from: View | null = null;
  private clock = 1;
  private seconds = 0;
  private width = 1;
  private height = 1;
  private ratio = 1;
  private unit = 1;
  private left = 0;
  private top = 0;
  private trail: Array<Array<[number, number]>> = [];
  private tones: string[];
  private faces: string[];

  constructor(
    private canvas: HTMLCanvasElement,
    private palette: Palette,
    private still: boolean,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't draw on a canvas.");
    this.context = context;
    this.tones = [0, 0.07, 0.14].map((amount) => mix(palette.brick, "#ffffff", amount));
    this.faces = [0.34, 0.28, 0.22].map((amount) => mix(palette.brick, "#000000", amount));
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.ratio = pixelRatio;
    this.canvas.width = Math.round(this.width * pixelRatio);
    this.canvas.height = Math.round(this.height * pixelRatio);
  }

  setView(view: View, seconds = 0): void {
    this.from = seconds > 0 && !this.still ? this.now() : null;
    this.clock = this.from ? 0 : 1;
    this.seconds = seconds;
    this.view = view;
  }

  setWall(wall: Wall, arena: ArenaSize, entrance: "placed" | "dropped" = "placed"): void {
    this.arena = arena;
    this.wall = { x: (arena.width - wall.width) / 2, y: arena.wallTop, width: wall.width, height: wall.height };
    const drop = entrance === "dropped" && !this.still;
    this.chips = wall.bricks.map((brick) => ({
      brick: { ...brick, x: brick.x + this.wall.x, y: brick.y + this.wall.y },
      shade: Math.floor(this.random() * 3),
      x: 0,
      y: 0,
      z: drop ? 16 + this.random() * 8 : 0,
      vx: 0,
      vy: 0,
      vz: 0,
      turn: drop ? this.random() * 4 : 0,
      spin: 0,
      clock: drop ? (brick.x / wall.width) * 0.5 + this.random() * 0.16 : 0,
      state: drop ? "waiting" : "home",
    }));
  }

  scatter(): void {
    this.chips.forEach((chip, index) => {
      if (chip.state === "home") this.throwChip(index, (this.random() - 0.5) * 30, (this.random() - 0.3) * 24);
    });
  }

  handle(events: RoundEvent[]): void {
    for (const event of events) {
      if (event.type === "break") this.throwChip(event.brick, event.vx * 0.42, event.vy * 0.42);
    }
  }

  private throwChip(index: number, vx: number, vy: number): void {
    const chip = this.chips[index];
    if (!chip) return;
    chip.state = this.still ? "gone" : "flying";
    chip.clock = 0;
    chip.vx = vx + (this.random() - 0.5) * 10;
    chip.vy = vy;
    chip.vz = 11 + this.random() * 11;
    chip.spin = (this.random() - 0.5) * 16;
  }

  hover(): void {}
  leave(): void {}

  toArenaX(x: number): number {
    return (x - this.left) / this.unit;
  }

  frame(round: Round | null, seconds: number): boolean {
    let moving = this.clock < 1;
    if (moving) this.clock = Math.min(1, this.clock + seconds / this.seconds);
    this.aim();

    const { context } = this;
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.clearRect(0, 0, this.width, this.height);
    const dark = this.palette.scheme === "dark";

    context.fillStyle = dark ? "rgb(0 0 0 / .32)" : mix(this.palette.ground, this.palette.ink, 0.1);
    for (const { brick } of this.chips) this.box(brick.x, brick.y, brick.w, brick.h, 0);
    if (this.view.fit === "arena") this.drawRails(this.from ? ease(this.clock) : 1);

    context.fillStyle = dark ? "rgb(0 0 0 / .5)" : `color-mix(in srgb, ${this.palette.ink} 28%, transparent)`;
    for (const chip of this.chips) {
      if (chip.state === "home") this.box(chip.brick.x + 0.55, chip.brick.y + 0.85, chip.brick.w, chip.brick.h, 0.15);
    }
    for (const chip of this.chips) moving = this.moveChip(chip, seconds) || moving;
    for (const chip of this.chips) if (chip.state === "home") this.drawChip(chip);
    for (const chip of this.chips) if (chip.state !== "home" && chip.state !== "gone" && chip.state !== "waiting") this.drawChip(chip);
    if (round) this.drawRound(round);
    return moving || round !== null;
  }

  dispose(): void {}

  private now(): View {
    if (!this.from) return this.view;
    return { fit: this.view.fit, rect: lerpRect(this.from.rect, this.view.rect, ease(this.clock)) };
  }

  private target(view: View): { unit: number; left: number; top: number } {
    const box = view.fit === "wall" ? this.wall : { x: -0.9, y: -0.9, width: this.arena.width + 1.8, height: this.arena.height + 1.2 };
    const unit = Math.min(view.rect.width / box.width, view.rect.height / (box.height * SQUASH + FACE));
    return {
      unit,
      left: view.rect.x + view.rect.width / 2 - (box.x + box.width / 2) * unit,
      top: view.rect.y + view.rect.height / 2 - (box.y + box.height / 2) * unit * SQUASH,
    };
  }

  private aim(): void {
    const to = this.target(this.view);
    const start = this.from ? this.target(this.from) : to;
    const t = ease(this.clock);
    this.unit = lerp(start.unit, to.unit, t);
    this.left = lerp(start.left, to.left, t);
    this.top = lerp(start.top, to.top, t);
  }

  private box(x: number, y: number, w: number, h: number, radius: number): void {
    const { context, unit } = this;
    context.beginPath();
    context.roundRect(this.left + x * unit, this.top + y * unit * SQUASH, w * unit, h * unit * SQUASH, radius * unit);
    context.fill();
  }

  private moveChip(chip: Chip, seconds: number): boolean {
    if (chip.state === "home" || chip.state === "gone") return false;
    if (chip.state === "waiting") {
      chip.clock -= seconds;
      if (chip.clock <= 0) Object.assign(chip, { state: "dropping", clock: 0, vz: chip.z, spin: chip.turn });
      return true;
    }
    chip.clock += seconds;
    if (chip.state === "dropping") {
      const t = Math.min(1, chip.clock / 0.42);
      chip.z = chip.vz * (1 - t * t);
      chip.turn = chip.spin * (1 - ease(t));
      if (t >= 1) Object.assign(chip, { state: "home", z: 0, turn: 0, x: 0, y: 0 });
      return true;
    }
    chip.vz -= 52 * seconds;
    chip.x += chip.vx * seconds;
    chip.y += chip.vy * seconds;
    chip.z = Math.max(0, chip.z + chip.vz * seconds);
    if (chip.z === 0) {
      chip.vz *= -0.36;
      chip.vx *= 0.62;
      chip.vy *= 0.62;
      chip.spin *= 0.55;
    }
    chip.turn += chip.spin * seconds;
    if (chip.clock > 1) chip.state = "gone";
    return true;
  }

  private drawChip(chip: Chip): void {
    const { context, unit } = this;
    const { brick } = chip;
    const size = chip.state === "flying" ? Math.min(1, Math.max(0, (1.02 - chip.clock) / 0.27)) : 1;
    const gap = 0.055 * brick.scale;
    const w = (brick.w - gap * 2) * unit;
    const h = (brick.h - gap * 2) * unit * SQUASH;
    const face = FACE * brick.scale * unit;
    context.save();
    context.translate(
      this.left + (brick.x + brick.w / 2 + chip.x) * unit,
      this.top + (brick.y + brick.h / 2 + chip.y) * unit * SQUASH - chip.z * unit * 0.42,
    );
    context.rotate(chip.turn);
    context.scale(size, size);
    const radius = 0.15 * brick.scale * unit;
    context.fillStyle = this.faces[chip.shade]!;
    context.beginPath();
    context.roundRect(-w / 2, -h / 2, w, h + face * 0.72, radius);
    context.fill();
    context.fillStyle = this.tones[chip.shade]!;
    context.beginPath();
    context.roundRect(-w / 2, -h / 2 - face * 0.28, w, h, radius);
    context.fill();
    if (unit * brick.scale > 8) {
      const rim = 0.33 * brick.scale * unit;
      context.fillStyle = this.faces[2]!;
      context.globalAlpha = 0.55;
      context.beginPath();
      context.roundRect(-w / 2 + rim, -h / 2 - face * 0.28 + rim * 0.9, w - rim * 2, h - rim * 1.8, radius * 0.5);
      context.fill();
    }
    context.restore();
  }

  private drawRails(amount: number): void {
    const { context, arena } = this;
    context.globalAlpha = amount;
    const tone = this.palette.scheme === "dark" ? 0.16 : 0.5;
    for (const [offset, colour] of [
      [0.5, mix(this.palette.ground, this.palette.ink, 0.28)],
      [0, mix(this.palette.ground, "#ffffff", tone)],
    ] as const) {
      context.fillStyle = colour;
      this.box(-0.9, -0.9 + offset, arena.width + 1.8, 0.9, 0.35);
      this.box(-0.9, -0.9 + offset, 0.9, arena.height + 1, 0.35);
      this.box(arena.width, -0.9 + offset, 0.9, arena.height + 1, 0.35);
    }
    context.globalAlpha = 1;
  }

  private drawRound(round: Round): void {
    const { context, unit, palette } = this;
    round.balls.forEach((ball, index) => {
      const trail = (this.trail[index] ??= []);
      if (ball.held > 0 || this.still) trail.length = 0;
      else trail.unshift([ball.x, ball.y]);
      if (trail.length > 12) trail.length = 12;
      context.strokeStyle = palette.ball;
      context.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        context.globalAlpha = 0.3 * (1 - i / trail.length);
        context.lineWidth = BALL_RADIUS * 1.6 * unit * (1 - i / trail.length);
        context.beginPath();
        context.moveTo(this.left + trail[i - 1]![0] * unit, this.top + trail[i - 1]![1] * unit * SQUASH);
        context.lineTo(this.left + trail[i]![0] * unit, this.top + trail[i]![1] * unit * SQUASH);
        context.stroke();
      }
      context.globalAlpha = 1;
      const x = this.left + ball.x * unit;
      const y = this.top + ball.y * unit * SQUASH;
      const r = BALL_RADIUS * unit;
      context.fillStyle = `color-mix(in srgb, ${palette.scheme === "dark" ? "#000" : palette.ink} 30%, transparent)`;
      context.beginPath();
      context.ellipse(x + r * 0.5, y + r * 0.7, r, r * 0.8, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = palette.ball;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
      context.save();
      context.clip();
      context.translate(x, y);
      context.rotate(round.time * 9 + index);
      context.fillStyle = palette.stripe;
      context.fillRect(-r, -r * 0.24, r * 2, r * 0.48);
      context.restore();
    });
    const batX = round.bat.x - BAT_WIDTH / 2;
    context.fillStyle = mix(palette.bat, "#000000", 0.32);
    this.box(batX, round.bat.y + 0.35, BAT_WIDTH, BAT_HEIGHT + 0.1, 0.55);
    context.fillStyle = palette.bat;
    this.box(batX, round.bat.y - 0.1, BAT_WIDTH, BAT_HEIGHT + 0.1, 0.55);
  }
}
