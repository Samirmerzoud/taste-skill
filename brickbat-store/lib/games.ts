import { layPrice } from "./bricks.ts";

export type Palette = {
  /** Page colour behind the wall. */
  ground: string;
  /** Text on the ground. */
  ink: string;
  brick: string;
  ball: string;
  stripe: string;
  bat: string;
  /** Button colour and the text on it. */
  button: string;
  onButton: string;
  scheme: "light" | "dark";
};

export type Game = {
  slug: string;
  title: string;
  /** One line for the shelf. */
  line: string;
  about: string[];
  /** Full price in whole dollars. */
  price: number;
  /** What one brick takes off, in cents. */
  brickCents: number;
  players: string;
  /** Used by the shelf filter. */
  company: Array<"alone" | "together">;
  length: string;
  controls: string;
  size: string;
  systems: string;
  languages: string;
  released: string;
  art: { alt: string; focus: string };
  still?: { alt: string; caption: string };
  palette: Palette;
};

export const GAMES: readonly Game[] = [
  {
    slug: "milk-float-grand-prix",
    title: "Milk Float Grand Prix",
    line: "Race electric milk vans down seaside hills and keep the bottles whole.",
    about: [
      "You drive a milk float: slow, tall and full of glass. Every corner tips it a little further, and every broken bottle adds a second to your time. The fastest driver often loses to the one who still has milk.",
      "There are twelve towns and four floats to a street. Share one screen with friends, or drive the whole season alone.",
    ],
    price: 48,
    brickCents: 20,
    players: "1 to 4",
    company: ["alone", "together"],
    length: "About 9 hours for one season",
    controls: "Gamepad or keyboard",
    size: "6.2 GB",
    systems: "Windows, Mac, Linux",
    languages: "English, French, Spanish, Arabic",
    released: "October 2026",
    art: {
      alt: "A cream and red milk float tips onto two wheels on a steep seaside street, with three more floats chasing it at sunrise.",
      focus: "38% 50%",
    },
    still: {
      alt: "A mint green milk float seen from behind, heading down a narrow cobbled street towards a harbour, with two floats ahead.",
      caption: "Whitecliff, the third town. The harbour wall is closer than it looks.",
    },
    palette: {
      ground: "#A9D5F2",
      ink: "#12203F",
      brick: "#DB3F28",
      ball: "#12203F",
      stripe: "#FFFFFF",
      bat: "#F7C843",
      button: "#12203F",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "brass-band-brawl",
    title: "Brass Band Brawl",
    line: "Eight musicians fight over one bandstand, on the beat if they can.",
    about: [
      "Pick an instrument and knock the rest of the band off the stage. The trombone reaches far and swings slowly. Cymbals hit hardest when you clap them on the beat. The tuba fits over most heads.",
      "A fight lasts about two minutes. Eight people can play on one screen or online, and the computer fills any empty places.",
    ],
    price: 40,
    brickCents: 20,
    players: "1 to 8",
    company: ["together"],
    length: "Two minutes a fight",
    controls: "Gamepad, or two players on one keyboard",
    size: "3.1 GB",
    systems: "Windows, Mac, Linux",
    languages: "English, French, German, Arabic",
    released: "June 2026",
    art: {
      alt: "Seven cartoon band members in blue uniforms fight in a heap with a tuba, a trombone, cymbals and a drum with a boot through it.",
      focus: "50% 50%",
    },
    palette: {
      ground: "#FFC233",
      ink: "#14265E",
      brick: "#1F49B6",
      ball: "#BE2917",
      stripe: "#FFFFFF",
      bat: "#FFFFFF",
      button: "#14265E",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "low-tide-post",
    title: "Low Tide Post",
    line: "Deliver letters across the sand before the sea comes back.",
    about: [
      "The tide stays out for forty minutes. In that time you cycle over the sand to the houses on stilts, hand over the post and get home dry. Watch the clouds, the birds and the colour of the sand, because nobody puts up signs out here.",
      "Each letter changes who talks to you tomorrow. If you miss the tide, you spend the night in whichever house lets you in.",
    ],
    price: 36,
    brickCents: 15,
    players: "1",
    company: ["alone"],
    length: "About 12 hours",
    controls: "Gamepad, or keyboard and mouse",
    size: "8.4 GB",
    systems: "Windows, Mac",
    languages: "English, French, Japanese, Arabic",
    released: "March 2026",
    art: {
      alt: "A postwoman in a coral raincoat cycles across wet sand towards a house on tall stilts, with birds lifting off ahead of her.",
      focus: "40% 60%",
    },
    palette: {
      ground: "#CFDACF",
      ink: "#1C302D",
      brick: "#EC5B3B",
      ball: "#1C302D",
      stripe: "#FFFFFF",
      bat: "#35544F",
      button: "#1C302D",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "rooftop-pelota",
    title: "Rooftop Pelota",
    line: "Three against three, one wall, and a long way down for the ball.",
    about: [
      "Pelota with a basket glove, played on the roofs of a harbour town. Throw the ball at the wall, catch it on the way back and keep it out of the street. The wind, the washing lines and the water tanks are all in play.",
      "Every roof is a different court. Win over the neighbours on the balconies and they lend you the next one.",
    ],
    price: 30,
    brickCents: 10,
    players: "1 to 4",
    company: ["alone", "together"],
    length: "Ten minutes a match",
    controls: "Gamepad or keyboard",
    size: "2.7 GB",
    systems: "Windows, Mac, Linux",
    languages: "English, Spanish, French, Arabic",
    released: "August 2026",
    art: {
      alt: "A pelota player in white leaps to hit the ball with a basket glove against a tall ochre wall on a rooftop above a harbour.",
      focus: "36% 40%",
    },
    still: {
      alt: "A three against three pelota match on a rooftop court at dusk, with neighbours watching from balconies all around.",
      caption: "The fish market roof, after the lights come on.",
    },
    palette: {
      ground: "#EBAA3C",
      ink: "#0E2C30",
      brick: "#14585C",
      ball: "#A02D18",
      stripe: "#FFF3DC",
      bat: "#FFF3DC",
      button: "#0E2C30",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "night-plow",
    title: "Night Plow",
    line: "Keep one mountain road open until morning.",
    about: [
      "It snows from ten at night until six. You have one truck, forty kilometres of road and a radio that tells you who is stuck. Clear the pass, salt the bends and decide who gets help first.",
      "There is no score. At six the sun comes up and you see the road you made.",
    ],
    price: 24,
    brickCents: 10,
    players: "1",
    company: ["alone"],
    length: "One night takes 40 minutes",
    controls: "Gamepad, wheel or keyboard",
    size: "4.8 GB",
    systems: "Windows, Linux",
    languages: "English, German, Japanese",
    released: "January 2026",
    art: {
      alt: "A yellow snowplow clears a mountain road at night, its headlights catching the snow it throws aside.",
      focus: "72% 60%",
    },
    palette: {
      ground: "#1B2D50",
      ink: "#F4EEE2",
      brick: "#F2AE24",
      ball: "#FFFFFF",
      stripe: "#D93A26",
      bat: "#DCE6F4",
      button: "#F2AE24",
      onButton: "#111C33",
      scheme: "dark",
    },
  },
  {
    slug: "the-tap-shoe-murders",
    title: "The Tap Shoe Murders",
    line: "A dancer is missing, and everyone heard her steps after she had gone.",
    about: [
      "It is 1934 and the show opens in three hours. Question the cast, search the dressing rooms and listen. Each dancer taps in a rhythm of their own, and one of them was on stage at the wrong time.",
      "The culprit changes with every new game, so the ending can't be looked up.",
    ],
    price: 18,
    brickCents: 5,
    players: "1",
    company: ["alone"],
    length: "About 3 hours a case",
    controls: "Mouse, touch or gamepad",
    size: "900 MB",
    systems: "Windows, Mac, Linux",
    languages: "English, French, Italian",
    released: "February 2025",
    art: {
      alt: "A pair of black tap shoes stands alone in a spotlight while dancers watch from behind a red curtain and a detective's shadow crosses the stage.",
      focus: "62% 60%",
    },
    palette: {
      ground: "#F6ACA5",
      ink: "#201416",
      brick: "#231719",
      ball: "#B2140F",
      stripe: "#FFFFFF",
      bat: "#FFFFFF",
      button: "#201416",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "demolition-florist",
    title: "Demolition Florist",
    line: "Bring the tower down where the flowers should grow.",
    about: [
      "Each level is one empty building and a box of seeds. Place the charges, choose the moment and watch where the rubble lands, because the seeds only grow where it falls.",
      "There are sixty small puzzles. Most take a few tries and about five minutes.",
    ],
    price: 15,
    brickCents: 5,
    players: "1",
    company: ["alone"],
    length: "About 6 hours",
    controls: "Mouse, touch or gamepad",
    size: "1.4 GB",
    systems: "Windows, Mac, Linux",
    languages: "English, French, Spanish, Arabic",
    released: "April 2025",
    art: {
      alt: "A clay florist in a hard hat pushes down a plunger while a grey tower block collapses into a field of wildflowers.",
      focus: "30% 45%",
    },
    palette: {
      ground: "#C3DFCE",
      ink: "#16352A",
      brick: "#E24F86",
      ball: "#16352A",
      stripe: "#FFFFFF",
      bat: "#F5C23B",
      button: "#16352A",
      onButton: "#FFFFFF",
      scheme: "light",
    },
  },
  {
    slug: "moth-squadron",
    title: "Moth Squadron",
    line: "Lead five moths round the garden lamps while a bat hunts in the dark.",
    about: [
      "Fly in formation and stay in the light, where the bat can't see you. Bulbs fail, webs appear overnight, and every lost moth leaves a gap the others have to cover.",
      "A run lasts about ten minutes. Your best one is saved, and the garden is laid out differently each time.",
    ],
    price: 12,
    brickCents: 5,
    players: "1 or 2",
    company: ["alone", "together"],
    length: "Ten minutes a run",
    controls: "Gamepad or keyboard",
    size: "650 MB",
    systems: "Windows, Mac, Linux",
    languages: "English, French, Arabic",
    released: "November 2025",
    art: {
      alt: "Five felt moths in tiny goggles fly in formation past a glowing street lamp and a spider web.",
      focus: "34% 55%",
    },
    palette: {
      ground: "#15281E",
      ink: "#F7E9C6",
      brick: "#DB6C36",
      ball: "#FFE79A",
      stripe: "#15281E",
      bat: "#F1DDA8",
      button: "#F3CF72",
      onButton: "#15281E",
      scheme: "dark",
    },
  },
];

export const FEATURED = "milk-float-grand-prix";

const bySlug = new Map(GAMES.map((game) => [game.slug, game]));

export function findGame(slug: string): Game | undefined {
  return bySlug.get(slug);
}

export function getGame(slug: string): Game {
  const game = bySlug.get(slug);
  if (!game) throw new Error(`No game called "${slug}"`);
  return game;
}

const counts = new Map<string, number>();

/** How many bricks the full price is built from. */
export function brickCount(game: Game): number {
  let count = counts.get(game.slug);
  if (count === undefined) {
    count = layPrice(game.price * 100).bricks.length;
    counts.set(game.slug, count);
  }
  return count;
}

/** All prices are kept in whole cents. */
export function priceAfter(game: Game, broken: number): number {
  const bricks = Math.max(0, Math.min(brickCount(game), Math.floor(broken)));
  return game.price * 100 - bricks * game.brickCents;
}

/** The lowest the wall can go. */
export function floorPrice(game: Game): number {
  return priceAfter(game, brickCount(game));
}
