// Writes each sub-page's copy notes into out/ after the build, so copy-lint finds
// the notes beside the page instead of the front page's. Usage: npm run build.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GAMES } from "../lib/games.ts";

const out = join(import.meta.dirname, "..", "out");

const FACTS = `# Copy notes: Brickbat

## Fact sheet
What it is: An online shop where each game's price is a wall of bricks a visitor plays down in thirty seconds.
Category: video games
For whom: PC and console players who like a small skill game between browsing and buying.  Not for: players who want a big catalogue or subscriptions.
Instead today: They buy on the big storefronts at full price, or wait for a sale set by the store.
True difference: The price is an object you can take apart: every brick is worth a set amount and the floor is printed before you play.
Numbers: Prices $12 to $48; 104 to 116 bricks a wall; 30 second rounds; 3 rounds a day; holds 24 hours (data, computer player).
People: none
Odd true details: A wall cleared early ends the round; losing a ball costs six tenths of a second.
Offer: Free rounds, three a day per game, best price held 24 hours; no payment is taken (sample shop).
Products: Eight invented games with key art, walls and floors.
Assumed: Games, prices, dates and sizes are invented samples (marked sample on the page).

## Six questions, answered from the brief
1. Who switched to them from what, and why? Not in the brief.
2. The one number they would bet the business on? The floor: the lowest price each wall can reach.
3. The objection buyers raise most? Not in the brief.
4. What are they bad at, or not for? Not in the brief.
5. A strange true detail of how they work? The shop's own bat plays rounds when asked.
6. Three real customer messages? Not in the brief.

## Voice card
Register: plain B2, short sentences, numbers where a number helps.
Hero form: imperative with a turn, because the shop is one action repeated.
Admission: This is a sample shop: the games are invented and no money is taken.
Enemy: Prices that appear by magic with no object behind them.
Customer words: "knock the price down".
Pairs: exact, not cold; playful, not jokey.
Person: "you" for what the visitor gets.
Humour: Microcopy may smile; never prices.
House words: wall, brick, floor, round, held price.
Never: exclamation marks, em dashes, "unlock", "seamless", invented reviews.
Five seconds: A game shop where the price is a wall of bricks you play down.
`;

const story = (spine, short) => `
## Story
Shape: claim-proofs (the offer first, then the recording, the chart and the floor table as proof).
Thread: the featured wall: $48 in bricks, down to $34.40 in one recorded round, floored at $24.80.
Turn: #replay | the timeline | the ball sails over the wall at sixteen point six seconds and thirty three bricks go at once | axis: standing → falling
Bookend: The close returns to the bag and what it holds.
Short: ${short}
Spine:
${spine}
`;

const draft = (lines) => `
## Draft
${lines}
Error: Give an email with an @ in it, such as name@example.com.
Sent: Order <number>, saved in this browser only.
Footer: Sample shop. The games, prices and terms are made up, and no money is taken.
`;

const notes = async (dir, asks, spine, draftLines) => {
  const askLines = asks.map(([ask, id, outcome]) => `- ${ask} -> #${id} : ${outcome}`).join("\n");
  const file = join(out, dir, ".taste-skill", "copy.md");
  await mkdir(join(out, dir, ".taste-skill"), { recursive: true });
  await writeFile(file, `${FACTS}\nAsks:\n${askLines}\n${story(spine, "three sections")}${draft(draftLines)}`);
  console.log(dir || "home");
};

// The front page keeps the full notes in the project; these are for every other page.
await notes("bag", [["open the bag", "bag", "show"]],
  `- H1: Your bag | beat: claim | section: #bag
- In the bag | beat: mechanism | section: #bag
- Place the order | beat: proof | section: #bag
- Close: Back to the games | beat: objection | section: #bag`,
  `H1: Your bag
H2: In the bag
Held prices, one line each, and the total.
H2: Place the order
Name, email, and one button. No payment is taken.`);

await notes("how", [["read how a round works", "how", "show"]],
  `- H1: How to play a round | beat: claim | section: #how
- The rules | beat: mechanism | section: #how
- Controls | beat: proof | section: #how
- Close: Start a round | beat: objection | section: #how`,
  `H1: How to play a round
H2: The rules
Seven lines: wall, ball, extra balls, losing one, the clock, the floor, the hold.
H2: Controls
Mouse, touch, keys, pause, leave.
H2: Start a round
Two buttons: play the featured game, or read the questions.`);

await notes("about", [["read about the shop", "about", "show"]],
  `- H1: About Brickbat | beat: claim | section: #about
- What is real here | beat: mechanism | section: #about
- Where the numbers come from | beat: proof | section: #about
- Close: Playing fair | beat: objection | section: #about`,
  `H1: About Brickbat
H2: What is real here
The round, the walls, the held prices and the bag all run in the browser.
H2: Where the numbers come from
Two thousand one hundred and sixty simulated rounds set the digit bars.
H2: Playing fair
Three rounds a day, the same wall whether you play or buy.`);

await notes("games", [["see all games", "shelf", "show"]],
  `- H1: All eight games | beat: claim | section: #shelf
- The walls | beat: mechanism | section: #shelf
- The floors | beat: proof | section: #shelf
- Close: Your bag | beat: objection | section: #shelf`,
  `H1: All eight games
H2: The walls
Each row: cover, one line, the wall at its price, the floor.
H2: The floors
Every lowest price, cheapest last.
H2: Your bag
Held prices wait there for twenty four hours.`);

for (const game of GAMES) {
  await notes(`games/${game.slug}`, [["play a round", "game", "show"]],
    `- H1: ${game.title} | beat: claim | section: #game
- What happens in it | beat: mechanism | section: #beats
- The wall | beat: proof | section: #game
- Close: All eight games | beat: objection | section: #beats`,
    `H1: ${game.title}
H2: What happens in it
Two paragraphs of the game working, from the sample text.
H2: The wall
Full price, bricks, floor, and the usual price from the computer player.
H2: All eight games
Back to the shelf.`);
}
