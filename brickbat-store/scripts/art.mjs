// Makes the sizes the site uses from the full pictures in art/. Usage: npm run art
import { mkdir, readdir, stat } from "node:fs/promises";
import { join, parse } from "node:path";
import sharp from "sharp";

const root = join(import.meta.dirname, "..");
const out = join(root, "public/art");
const widths = [480, 960, 1888];
const age = async (file) => (await stat(file).catch(() => null))?.mtimeMs ?? 0;

async function make(folder, suffix) {
  const files = (await readdir(join(root, folder))).filter((name) => /\.(webp|png|jpe?g)$/.test(name));
  for (const file of files) {
    const source = join(root, folder, file);
    const name = `${parse(file).name}${suffix}`;
    let made = 0;
    for (const width of widths) {
      const base = join(out, `${name}-${width}`);
      if ((await age(`${base}.avif`)) > (await age(source)) && (await age(`${base}.webp`)) > (await age(source))) continue;
      const picture = sharp(source).resize({ width, withoutEnlargement: true });
      await picture.clone().webp({ quality: 76, effort: 5 }).toFile(`${base}.webp`);
      await picture.clone().avif({ quality: width === 1888 ? 50 : 54, effort: 3 }).toFile(`${base}.avif`);
      made++;
    }
    console.log(made > 0 ? `${name}: ${made} sizes` : `${name}: up to date`);
  }
}

await mkdir(out, { recursive: true });
await make("art", "");
await make("art/stills", "-still");
