// Photographs every price wall with the real 3D scene, for the still pictures that
// show before the live wall loads. Run it again whenever a price or colour changes.
// Usage: CHROME_PATH=/path/to/chrome npm run walls
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { GAMES } from "../lib/games.ts";

const root = join(import.meta.dirname, "..");
const executablePath = process.env.CHROME_PATH;
if (!executablePath) {
  console.error("Set CHROME_PATH to the Chrome or Chromium program on this computer.");
  process.exit(1);
}

// The frame matches .still in round.module.css: 4% extra at each side, 6% above, 16% below.
const BOX = 2000;
const ASPECT = 3.546;
const boxHeight = BOX / ASPECT;
const frame = { width: Math.round(BOX * 1.08), height: Math.round(boxHeight * 1.22) };
const rect = { x: BOX * 0.04, y: boxHeight * 0.06, width: BOX, height: boxHeight };

const bundle = await build({
  stdin: {
    contents: `
      import { ToyStage } from "@/components/arena/toy-stage";
      import { layPrice } from "@/lib/bricks";
      import { WIDE_ARENA } from "@/lib/round";
      window.photograph = (game, frame, rect) => {
        const canvas = document.querySelector("canvas");
        const stage = new ToyStage(canvas, game.palette, true);
        stage.resize(frame.width, frame.height, 1);
        stage.setWall(layPrice(game.price * 100), WIDE_ARENA);
        stage.setView({ fit: "wall", rect });
        stage.frame(null, 0);
      };`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
  alias: { "@": root },
});

const browser = await puppeteer.launch({
  executablePath,
  headless: "shell",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
await mkdir(join(root, "public/walls"), { recursive: true });
const drawn = {};
for (const game of GAMES) {
  const page = await browser.newPage();
  await page.setViewport({ ...frame, deviceScaleFactor: 1 });
  await page.setContent(`<style>*{margin:0;background:transparent}canvas{display:block}</style><canvas></canvas>`);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate((game, frame, rect) => window.photograph(game, frame, rect), game, frame, rect);
  const shot = await page.screenshot({ omitBackground: true });
  await page.close();
  const file = join(root, "public/walls", game.slug);
  await sharp(shot).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`${file}.webp`);
  await sharp(shot).resize({ width: 1080 }).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(`${file}-small.webp`);
  drawn[game.slug] = { price: game.price, brick: game.palette.brick };
  console.log(`${game.title}: $${game.price}`);
}
await browser.close();
await writeFile(join(root, "data/walls.json"), `${JSON.stringify(drawn, null, 2)}\n`);
