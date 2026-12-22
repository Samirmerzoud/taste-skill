// Serves the finished site from out/. Usage: npm run build && npm start
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createBrotliCompress, constants } from "node:zlib";

const root = resolve(import.meta.dirname, "../out");
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const compressible = new Set([".html", ".css", ".js", ".json", ".txt", ".xml", ".svg", ".webmanifest"]);

async function find(pathname) {
  const file = normalize(join(root, pathname));
  if (file !== root && !file.startsWith(root + sep)) return null;
  for (const candidate of [file, join(file, "index.html"), `${file}.html`]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return { path: candidate, size: info.size };
  }
  return null;
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
  } catch {
    response.writeHead(400).end("Bad address");
    return;
  }
  const found = await find(pathname);
  const file = found ?? (await find("/404.html"));
  if (!file) {
    response.writeHead(503, { "content-type": "text/plain" }).end("Run npm run build first.");
    return;
  }
  const extension = extname(file.path);
  const headers = {
    "content-type": types[extension] ?? "application/octet-stream",
    "cache-control": pathname.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    vary: "accept-encoding",
  };
  const squeeze = compressible.has(extension) && /\bbr\b/.test(request.headers["accept-encoding"] ?? "");
  if (squeeze) headers["content-encoding"] = "br";
  else headers["content-length"] = file.size;
  response.writeHead(found ? 200 : 404, headers);
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  const stream = createReadStream(file.path);
  stream.on("error", () => response.destroy());
  if (squeeze) {
    const brotli = createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
    stream.pipe(brotli).pipe(response);
  } else stream.pipe(response);
});

server.listen(port, host, () => console.log(`Brickbat is running on http://localhost:${port}`));
