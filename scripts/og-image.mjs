// Renders the Open Graph image (public/og.png, 1200x630) from the built hero.
//   npm run build && npm run og && npm run build
// Needs Playwright with a Chromium browser available.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, normalize } from "node:path";
import { createRequire } from "node:module";

// require() so a globally installed Playwright (via NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)("playwright");

const root = resolve(import.meta.dirname, "..");
const dist = join(root, "dist");
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const file = join(dist, path.endsWith("/") ? `${path}index.html` : path);
  if (!file.startsWith(dist)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
// Frame the share card on the name, bio and photo.
await page.addStyleTag({
  content: `
    [data-prompt],[data-quick],[data-log],.skip-link{display:none!important}
    .hero{min-height:630px!important;padding-block:40px!important}
    .name{font-size:112px!important}
  `,
});
await page.screenshot({ path: join(root, "public", "og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
server.close();
console.log("wrote public/og.png");
