import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Brickbat: knock the price down, then buy the game",
    short_name: "Brickbat",
    description:
      "A video game shop where every price is a wall of bricks. Play a thirty second round, break what you can and pay what is left.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#12203f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
