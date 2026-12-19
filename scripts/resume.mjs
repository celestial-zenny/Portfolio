// Renders a one-page A4 résumé to public/resume.pdf from src/data/site.ts.
//   npm run resume
// Needs Playwright with a Chromium browser available. Commit the PDF it writes.
// Light on purpose: it prints cleanly and applicant-tracking systems read it as plain text.

import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = resolve(import.meta.dirname, "..");
const { site } = await import(pathToFileURL(join(root, "src", "data", "site.ts")).href);

const font = async (pkg, file) =>
  `data:font/woff2;base64,${(await readFile(join(root, "node_modules", "@fontsource", pkg, "files", file))).toString("base64")}`;
const f = {
  vt: await font("vt323", "vt323-latin-400-normal.woff2"),
  mono4: await font("ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff2"),
  mono5: await font("ibm-plex-mono", "ibm-plex-mono-latin-500-normal.woff2"),
  sans4: await font("ibm-plex-sans", "ibm-plex-sans-latin-400-normal.woff2"),
  sans5: await font("ibm-plex-sans", "ibm-plex-sans-latin-500-normal.woff2"),
  sans6: await font("ibm-plex-sans", "ibm-plex-sans-latin-600-normal.woff2"),
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const bare = (u) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
const domain = bare(site.url);
const github = site.links.find((l) => l.label === "GitHub");
const phone = site.links.find((l) => l.label === "WhatsApp");

const current = site.now.filter((r) => !r.done);

const projects = site.projects
  .filter((p) => p.resume !== false)
  .map((p) => {
    const link = p.visit ?? p.source;
    return `<li class="item">
      <div class="row"><h3>${esc(p.name)}</h3><span class="meta">${esc(p.status)}</span></div>
      <p>${esc(p.summary)}</p>
      <p class="sub">${esc(p.stack.join(" · "))}${link ? ` · <a href="${esc(link)}">${esc(bare(link))}</a>` : ""}</p>
    </li>`;
  })
  .join("");

const labs = site.labs
  .map((l) => `<li class="item"><h3>${esc(l.title)}</h3><p>${esc(l.detail)}</p></li>`)
  .join("");

const roles = current
  .map((r) => `<li class="role"><span>${esc(r.role)}</span><span class="org">${esc(r.org)}${r.term ? ` · ${esc(r.term)}` : ""}</span></li>`)
  .join("");

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(site.name)} · Résumé</title>
<style>
@font-face{font-family:VT323;src:url(${f.vt})}
@font-face{font-family:Mono;font-weight:400;src:url(${f.mono4})}
@font-face{font-family:Mono;font-weight:500;src:url(${f.mono5})}
@font-face{font-family:Sans;font-weight:400;src:url(${f.sans4})}
@font-face{font-family:Sans;font-weight:500;src:url(${f.sans5})}
@font-face{font-family:Sans;font-weight:600;src:url(${f.sans6})}
@page{size:A4;margin:13mm 14mm}
*{box-sizing:border-box;margin:0;padding:0}
:root{--ink:#10201f;--dim:#4f6761;--line:#d5dfdb;--amber:#9a5a00;--teal:#0d6a61}
body{font-family:Sans;color:var(--ink);font-size:9.9pt;line-height:1.45}
a{color:var(--teal);text-decoration:none}
header{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding-bottom:9px;border-bottom:2px solid var(--amber)}
h1{font-family:VT323;font-weight:400;font-size:34pt;line-height:.85;letter-spacing:.01em}
.headline{margin-top:5px;font-family:Mono;font-size:8.8pt;color:var(--dim)}
.contact{font-family:Mono;font-size:8.2pt;text-align:right;line-height:1.6}
.profile{margin:10px 0 2px;font-size:10pt}
.profile em{font-style:normal;color:var(--amber);font-weight:500}
.cols{display:grid;grid-template-columns:1.55fr 1fr;gap:0 22px}
h2{margin:12px 0 5px;font-family:Mono;font-size:8.6pt;font-weight:500;color:var(--amber);letter-spacing:.06em;text-transform:lowercase}
h2::before{content:"~/";color:var(--dim)}
ul{list-style:none}
.item{padding:4px 0 5px;border-bottom:1px solid var(--line);break-inside:avoid}
.item:last-child{border-bottom:0}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
h3{font-family:Mono;font-size:9.2pt;font-weight:500}
.meta{font-family:Mono;font-size:7.8pt;color:var(--dim);white-space:nowrap}
.sub{font-family:Mono;font-size:7.8pt;color:var(--dim);margin-top:1px}
.role{display:flex;flex-direction:column;padding:3px 0;border-bottom:1px solid var(--line)}
.role:last-child{border-bottom:0}
.role .org{font-family:Mono;font-size:7.8pt;color:var(--teal)}
.skills dt{font-family:Mono;font-size:7.8pt;color:var(--dim);margin-top:4px}
.skills dd{font-size:9pt}
.edu p+p{margin-top:4px}
.edu .sub{margin-top:0}
footer{margin-top:10px;padding-top:7px;border-top:1px solid var(--line);font-family:Mono;font-size:7.8pt;color:var(--dim);display:flex;justify-content:space-between}
</style></head><body>
<header>
  <div><h1>${esc(site.name)}</h1><p class="headline">${esc(site.headline)} · ${esc(site.location)}</p></div>
  <div class="contact">
    <a href="mailto:${esc(site.email)}">${esc(site.email)}</a><br>
    <a href="${esc(phone.url)}">${esc(phone.handle)}</a> (WhatsApp)<br>
    <a href="${esc(site.url)}">${esc(domain)}</a><br>
    <a href="${esc(github.url)}">${esc(bare(github.url))}</a>
  </div>
</header>
<p class="profile">${esc(site.bio)} <em>${esc(site.focus)}</em></p>
<div class="cols">
  <div>
    <h2>projects</h2><ul>${projects}</ul>
    <h2>security labs</h2><ul>${labs}</ul>
  </div>
  <div>
    <h2>roles</h2><ul>${roles}</ul>
    <h2>education</h2>
    <div class="edu">
      <p>Cybersecurity Science, 200 level<br><span class="sub">Federal University of Technology, Owerri (FUTO)</span></p>

    </div>
    <h2>certifications</h2>
    <ul>${[...site.certs]
      .sort((a, b) => Number(b.security) - Number(a.security))
      .map((c) => `<li class="role"><span>${esc(c.name)}</span><span class="org">${esc(c.issuer)} · ${esc(c.status ?? c.date)}</span></li>`)
      .join("")}</ul>
    <h2>skills</h2>
    <dl class="skills">
      <dt>security</dt><dd>${esc(site.stack.security.join(", "))}</dd>
      <dt>build</dt><dd>${esc(site.stack.build.join(", "))}</dd>
    </dl>
    <h2>freelance</h2>
    <p>Websites, web apps, security reviews, technical writing and Web3 community work.</p>
    <p class="sub"><a href="${esc(site.url)}/services/">${esc(domain)}/services</a></p>
  </div>
</div>
<footer><span>Write-ups: ${esc(domain)}/writeups</span><span>Updated ${new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span></footer>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const out = join(root, "public", "resume.pdf");
await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
await page.setViewportSize({ width: 794, height: 1123 });
if (process.argv.includes("--preview")) await page.screenshot({ path: process.argv[process.argv.indexOf("--preview") + 1], fullPage: true });
await browser.close();

const pages = ((await readFile(out, "latin1")).match(/\/Type\s*\/Page[^s]/g) ?? []).length;
console.log(`wrote public/resume.pdf (${pages} page${pages === 1 ? "" : "s"})`);
if (pages !== 1) process.exitCode = 1;
