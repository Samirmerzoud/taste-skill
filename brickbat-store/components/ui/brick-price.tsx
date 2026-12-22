import { layPrice, type Brick } from "@/lib/bricks";
import { money } from "@/lib/money";

const FACE = 0.62;

function outline(bricks: Brick[], drop: number): string {
  return bricks
    .map(({ x, y, w, h, scale }) => {
      const gap = 0.09 * scale;
      const round = (value: number) => Number(value.toFixed(2));
      return `M${round(x + gap)} ${round(y + gap + drop)}h${round(w - gap * 2)}v${round(h - gap * 2)}h${round(gap * 2 - w)}z`;
    })
    .join("");
}

/** A price drawn in flat bricks, light enough to repeat down a list. */
export function BrickPrice({ cents, className }: { cents: number; className?: string }) {
  const wall = layPrice(cents);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${wall.width} ${wall.height + FACE}`}
      role="img"
      aria-label={money(cents)}
      preserveAspectRatio="xMinYMax meet"
    >
      <path d={outline(wall.bricks, FACE)} fill="color-mix(in srgb, var(--brick) 66%, black)" />
      <path d={outline(wall.bricks, 0)} fill="var(--brick)" />
    </svg>
  );
}
