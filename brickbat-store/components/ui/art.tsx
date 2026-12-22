import type { Game } from "@/lib/games";

const WIDTHS = [480, 960, 1888];

type Props = {
  game: Game;
  /** The key picture, or the shot from inside the game. */
  shot?: "art" | "still";
  sizes: string;
  eager?: boolean;
  className?: string;
  /** Overrides the text for places where the picture repeats what the words say. */
  alt?: string;
};

export function Art({ game, shot = "art", sizes, eager = false, className, alt }: Props) {
  const name = shot === "still" ? `${game.slug}-still` : game.slug;
  const set = (type: string) => WIDTHS.map((width) => `/art/${name}-${width}.${type} ${width}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        className={className}
        src={`/art/${name}-960.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        alt={alt ?? (shot === "still" ? game.still?.alt : game.art.alt) ?? ""}
        width={1888}
        height={1248}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        style={shot === "art" ? { objectPosition: game.art.focus } : undefined}
      />
    </picture>
  );
}
