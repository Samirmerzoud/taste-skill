/**
 * Turns a price into a wall.
 *
 * Every glyph is drawn on a grid of half-brick columns and brick courses. Each
 * course is then cut into whole and half bricks, with the joints shifted by half
 * a brick on every other course, the way a real wall is laid.
 *
 * One unit is the width of half a brick.
 */

export const COURSE = 1.4;
export const GLYPH_ROWS = 9;
export const GLYPH_GAP = 2;
export const CENTS_SCALE = 0.5;

const GLYPHS: Record<string, readonly string[]> = {
  "0": [
    "..########..",
    ".##########.",
    "####....####",
    "####....####",
    "####....####",
    "####....####",
    "####....####",
    ".##########.",
    "..########..",
  ],
  "1": [
    "....####....",
    "..######....",
    "########....",
    "....####....",
    "....####....",
    "....####....",
    "....####....",
    "############",
    "############",
  ],
  "2": [
    "..########..",
    ".##########.",
    "####....####",
    ".......#####",
    "....#######.",
    "..#######...",
    "######......",
    "############",
    "############",
  ],
  "3": [
    "..########..",
    ".##########.",
    "####....####",
    "........####",
    "...########.",
    "........####",
    "####....####",
    ".##########.",
    "..########..",
  ],
  "4": [
    "####...####.",
    "####...####.",
    "####...####.",
    "####...####.",
    "############",
    "############",
    ".......####.",
    ".......####.",
    ".......####.",
  ],
  "5": [
    "############",
    "############",
    "####........",
    "##########..",
    "###########.",
    "........####",
    "####....####",
    ".##########.",
    "..########..",
  ],
  "6": [
    "...########.",
    ".##########.",
    "####........",
    "##########..",
    "###########.",
    "####....####",
    "####....####",
    ".##########.",
    "..########..",
  ],
  "7": [
    "############",
    "############",
    ".......#####",
    "......#####.",
    ".....#####..",
    "....#####...",
    "....####....",
    "....####....",
    "....####....",
  ],
  "8": [
    "..########..",
    ".##########.",
    "####....####",
    "####....####",
    ".##########.",
    "####....####",
    "####....####",
    ".##########.",
    "..########..",
  ],
  "9": [
    "..########..",
    ".##########.",
    "####....####",
    "####....####",
    ".###########",
    "..##########",
    "........####",
    ".##########.",
    ".########...",
  ],
  $: [
    "....##....",
    ".########.",
    "##########",
    "####......",
    "##########",
    "......####",
    "##########",
    ".########.",
    "....##....",
  ],
};

export type Brick = {
  /** Left edge, top edge, width and height in units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 1 for a normal brick, 0.5 for the small bricks that spell the cents. */
  scale: number;
  /** Which character of the price the brick belongs to. */
  glyph: number;
  /** Course number inside its glyph. */
  row: number;
};

export type Wall = {
  bricks: Brick[];
  width: number;
  height: number;
  text: string;
};

function layGlyph(char: string, glyph: number, left: number, scale: number, out: Brick[]): number {
  const rows = GLYPHS[char];
  if (!rows) throw new Error(`No bricks for "${char}"`);
  const columns = rows[0]!.length;
  rows.forEach((line, row) => {
    let start = -1;
    for (let column = 0; column <= columns; column++) {
      const filled = column < columns && line[column] === "#";
      if (filled && start < 0) start = column;
      const joint = start >= 0 && column > start && (column - row) % 2 === 0;
      if (start >= 0 && (!filled || joint)) {
        out.push({
          x: left + start * scale,
          y: row * COURSE * scale,
          w: (column - start) * scale,
          h: COURSE * scale,
          scale,
          glyph,
          row,
        });
        start = filled ? column : -1;
      }
    }
  });
  return columns * scale;
}

/** Lays a price such as 4800 or 3140 (in cents) as a wall of bricks. */
export function layPrice(cents: number): Wall {
  const dollars = Math.floor(cents / 100);
  const rest = Math.round(cents % 100);
  const bricks: Brick[] = [];
  let left = 0;
  let glyph = 0;
  for (const char of `$${dollars}`) {
    if (glyph > 0) left += GLYPH_GAP;
    left += layGlyph(char, glyph, left, 1, bricks);
    glyph++;
  }
  let text = `$${dollars}`;
  if (rest > 0) {
    const small = String(rest).padStart(2, "0");
    text += `.${small}`;
    left += GLYPH_GAP * 0.75;
    [...small].forEach((char, index) => {
      if (index > 0) left += GLYPH_GAP * CENTS_SCALE;
      left += layGlyph(char, glyph, left, CENTS_SCALE, bricks);
      glyph++;
    });
  }
  return { bricks, width: left, height: GLYPH_ROWS * COURSE, text };
}

/** The bricks of one digit on its own, for charts. */
export function layDigit(digit: number): Wall {
  const bricks: Brick[] = [];
  const width = layGlyph(String(digit), 0, 0, 1, bricks);
  return { bricks, width, height: GLYPH_ROWS * COURSE, text: String(digit) };
}
