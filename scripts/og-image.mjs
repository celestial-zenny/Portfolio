// Renders the Open Graph image (public/og.png, 1200x630) from the built hero, with the
// starting price of each service group in place of the bio.
//   npm run build && npm run og && npm run build
// Rerun it after changing the hero or any price.
// Needs Playwright with a Chromium browser available.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, normalize } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

// require() so a globally installed Playwright (via NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)("playwright");

const root = resolve(import.meta.dirname, "..");
const dist = join(root, "dist");
const { site } = await import(pathToFileURL(join(root, "src", "data", "site.ts")).href);
const rows = site.services.groups.map((g) => [
  g.name.toLowerCase(),
  `from ₦${Math.min(...(g.items.some((i) => i.unit !== "per month") ? g.items.filter((i) => i.unit !== "per month") : g.items).map((i) => i.ngn)).toLocaleString("en-US")}`,
]);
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
// Frame the share card on the name, photo and services.
await page.addStyleTag({
  content: `
    [data-prompt],[data-quick],[data-log],[data-bio],.boot-line,.skip-link{display:none!important}
    .hero{min-height:630px!important;padding-block:32px!important}
    .intro{margin-block:6px 0!important;align-items:center!important}
    .name{font-size:92px!important;margin-bottom:16px!important}
    .meta{margin-bottom:24px!important}
    .og-svc{margin:0;font-family:var(--font-mono);font-size:19px}
    .og-svc .cmd{margin:0 0 12px;color:var(--color-text)}
    .og-svc .ps1{color:var(--color-cyan)}
    .og-svc ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 36px;margin:0;padding:0;list-style:none;border-top:1px solid var(--color-line);max-width:600px}
    .og-svc li{display:flex;justify-content:space-between;gap:16px;padding:8px 2px;border-bottom:1px solid var(--color-line)}
    .og-svc .k{color:var(--color-cyan)}
    .og-svc .v{color:var(--color-amber);font-weight:500;font-variant-numeric:tabular-nums}
  `,
});
await page.evaluate((rows) => {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
  const box = el("div", "og-svc");
  const cmd = el("p", "cmd");
  cmd.append(el("span", "ps1", "guest@kelechi:~$ "), "services");
  const list = el("ul");
  for (const [k, v] of rows) {
    const li = el("li");
    li.append(el("span", "k", k), el("span", "v", v));
    list.append(li);
  }
  box.append(cmd, list);
  document.querySelector("[data-bio]").after(box);
}, rows);
await page.screenshot({ path: join(root, "public", "og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
server.close();
console.log("wrote public/og.png");
