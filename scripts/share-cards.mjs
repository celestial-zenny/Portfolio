// Renders a 1200x630 share card for each write-up and subpage into public/og/.
//   npm run cards
// Needs Playwright with a Chromium browser available. Commit the PNGs it writes.

import { readFile, readdir, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const root = resolve(import.meta.dirname, "..");
const out = join(root, "public", "og");
// Fonts are inlined as data URLs: a page set with setContent can't read local files.
const fontData = async (pkg, file) =>
  `data:font/woff2;base64,${(await readFile(join(root, "node_modules", "@fontsource", pkg, "files", file))).toString("base64")}`;
const fonts = {
  vt323: await fontData("vt323", "vt323-latin-400-normal.woff2"),
  mono400: await fontData("ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff2"),
  mono500: await fontData("ibm-plex-mono", "ibm-plex-mono-latin-500-normal.woff2"),
};

// Minimal frontmatter reader: the write-ups only use flat keys.
function frontmatter(md) {
  const block = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const data = {};
  for (const line of block.split("\n")) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith("[")) v = v.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    else v = v.replace(/^"(.*)"$/, "$1");
    data[m[1]] = v;
  }
  return data;
}

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const cards = [];
const dir = join(root, "src", "content", "writeups");
for (const file of (await readdir(dir)).filter((f) => f.endsWith(".md"))) {
  const id = file.replace(/\.md$/, "");
  const d = frontmatter(await readFile(join(dir, file), "utf8"));
  cards.push({ out: `writeups/${id}.png`, path: `~/writeups/${id}`, tag: d.kind, title: d.title, foot: d.stack.join(" · ") });
}
// Services: starting price per group, read from the content file (Node strips the TS types).
const { site } = await import(pathToFileURL(join(root, "src", "data", "site.ts")).href);
const ngn = (n) => `₦${n.toLocaleString("en-US")}`;
cards.push({
  out: "services.png",
  path: "~/services",
  tag: "services",
  title: "Websites, security reviews and writing",
  foot: "Nigeria and international rates",
  rows: site.services.groups.map((g) => [g.name.toLowerCase(), `from ${ngn(Math.min(...(g.items.some((i) => i.unit !== "per month") ? g.items.filter((i) => i.unit !== "per month") : g.items).map((i) => i.ngn)))}`]),
});
cards.push(
  { out: "writeups.png", path: "~/writeups", tag: "index", title: "How I built things, and what broke along the way", foot: "Write-ups" },
  { out: "uses.png", path: "~/uses", tag: "uses", title: "The OS, tools and services I use day to day", foot: "Parrot · Wazuh · Burp Suite · Python · Rust" },
  { out: "hall-of-fame.png", path: "~/hall-of-fame", tag: "ctf", title: "There's a flag hidden on this site. Who found it?", foot: "Hall of fame" },
);

const html = (c) => `<!doctype html><html><head><style>
@font-face{font-family:VT323;src:url(${fonts.vt323})}
@font-face{font-family:Plex;font-weight:400;src:url(${fonts.mono400})}
@font-face{font-family:Plex;font-weight:500;src:url(${fonts.mono500})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#0b1517;color:#d3e4dc;font-family:Plex;position:relative;overflow:hidden}
body::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to bottom,rgb(0 0 0/.12) 0 1px,transparent 1px 3px);pointer-events:none}
.bar{display:flex;justify-content:space-between;align-items:center;height:64px;padding:0 64px;border-bottom:1px solid #1f3236;color:#6f8d86;font-size:22px}
.bar .ps1{color:#6fd3c8}
main{position:absolute;left:64px;right:64px;top:116px;bottom:120px;display:flex;flex-direction:column;justify-content:center;border-left:4px solid #ffb547;padding-left:40px}
.tag{font-size:26px;font-weight:500;color:${c.tag === "project" ? "#6fd3c8" : "#ffb547"};margin-bottom:20px}
.split{flex-direction:row;align-items:center;justify-content:space-between;gap:48px}
.split .lead{flex:1;min-width:0}
.rows{width:390px;flex:none;margin:0;padding:0;list-style:none;border-top:1px solid #1f3236;font-size:24px}
.rows li{display:flex;justify-content:space-between;gap:24px;padding:16px 4px;border-bottom:1px solid #1f3236}
.rows .k{color:#6fd3c8}
.rows .v{color:#ffb547;font-weight:500}
h1{font-family:VT323;font-weight:400;font-size:var(--size);line-height:.95;color:#ffb547;text-shadow:0 0 18px rgb(255 181 71/.25);text-wrap:balance}
footer{position:absolute;left:64px;right:64px;bottom:44px;display:flex;justify-content:space-between;align-items:baseline;gap:40px;font-size:22px}
footer .stack{color:#6f8d86;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
footer .who{color:#d3e4dc;white-space:nowrap}
</style></head><body>
<div class="bar"><span><span class="ps1">guest@kelechi</span>:${escape(c.path)}$</span><span>zennychukwu.vercel.app</span></div>
${
  c.rows
    ? `<main class="split"><div class="lead"><p class="tag">[${escape(c.tag)}]</p><h1>${escape(c.title)}</h1></div><ul class="rows">${c.rows
        .map(([k, v]) => `<li><span class="k">${escape(k)}</span><span class="v">${escape(v)}</span></li>`)
        .join("")}</ul></main>`
    : `<main><p class="tag">[${escape(c.tag)}]</p><h1>${escape(c.title)}</h1></main>`
}
<footer><span class="stack">${escape(c.foot)}</span><span class="who">Ekuma Kelechi Azubuike</span></footer>
</body></html>`;

await mkdir(join(out, "writeups"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const c of cards) {
  await page.setContent(html(c), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // Shrink the title until it fits the panel.
  await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const main = document.querySelector("main");
    for (let size = 120; size >= 56; size -= 4) {
      h1.style.setProperty("--size", `${size}px`);
      if (main.scrollHeight <= main.clientHeight) break;
    }
  });
  // Palette PNG keeps each card small without visible banding on this flat palette.
  const png = await page.screenshot();
  await sharp(png).png({ palette: true, quality: 90, effort: 10 }).toFile(join(out, c.out));
  console.log(`wrote public/og/${c.out}`);
}
await browser.close();
