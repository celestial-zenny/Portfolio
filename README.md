# Portfolio

Personal site of Ekuma Kelechi Azubuike. Astro, static output, deployed on Vercel.

## Editing content

Everything on the page comes from [`src/data/site.ts`](src/data/site.ts): bio, projects,
labs, roles, links and the footer line. Edit that file and rebuild; no component changes needed.
Open `TODO` comments in it mark details still to confirm.

## Services and prices

The `~/services` section is built from `services` in `site.ts`: four groups, each service with a
summary, what's included, delivery time and two separate starting rates (`ngn` for Nigeria, `usd`
for international). The Nigeria / International toggle runs in the browser and stores nothing.
The same section is also its own page at `/services/` (for sharing). Its share card lists the
lowest starting price per group from `site.ts`, so rerun `npm run cards` after changing prices.
Each service row has its own quote links (email and WhatsApp, prefilled with "Quote: <service>"); there are no forms.

## Certifications

`~/certs` is built from `certs` in `site.ts` (security first). Each Verify link currently points
to the Credly profile; swap in individual badge URLs where the `TODO` comments are. Certs also
appear on the résumé, so rerun `npm run resume` after editing them.

## Write-ups

Long-form write-ups live in `src/content/writeups/*.md` and build to `/writeups/<file-name>/`.
Frontmatter: `title`, `summary`, `kind` (`project` or `lab`), `stack`, optional `repo` and
`project`, and `order`. Link one from a project or lab in `site.ts` with `writeup: "<file-name>"`.
Code blocks are not syntax-highlighted on purpose: highlighters add inline styles the CSP blocks.

The feed at `/writeups/rss.xml` is built from the same files.

Tier two (`ctf --hard`) is a chain of AES-256-GCM stages in `src/data/ctf2.json`; each stage's
key comes from the previous answer, so only ciphertext is committed. Its answers and builder live
in `ctf-private/`, which is git-ignored: keep a backup of that folder somewhere private. Rebuild
the chain with `node ctf-private/build.mjs`.

## Uses and sitemap

`/uses/` is built from `uses` in `site.ts`. The sitemap (`/sitemap-index.xml`) is generated on
every build from `site` in `astro.config.mjs`; update that and `robots.txt` if the domain changes.

## Hall of fame

People who solve the terminal CTF email the flag. Add them to `hallOfFame` in `site.ts`
(`handle`, `date`, optional `link`), newest first, and they show up on `/hall-of-fame/`.

## Security contact

`public/.well-known/security.txt` follows RFC 9116. Update its `Expires` date before
2027-12-01. If the domain changes, update its `Canonical:` line and `url` in `site.ts`.

## Development

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```

## Photo

The original portrait is never committed (it carries EXIF data). Put it in `photo/`
(git-ignored) and run:

```bash
npm run photo
```

This crops it from the mid-chest up, strips all metadata and writes
`public/images/kelechi.webp`. The amber duotone is applied in CSS. Adjust the crop with the
`CROP_LEFT`, `CROP_TOP`, `CROP_WIDTH` and `CROP_HEIGHT` env vars (fractions of the original).

## Share image

`public/og.png` is rendered from the built hero, with the lowest naira price of each service group from `site.services` in place of the bio (needs Playwright with Chromium). Rerun it after changing the hero or any price:

```bash
npm run build && npm run og && npm run build
```

Each write-up and subpage has its own card in `public/og/`. After adding or renaming a write-up:

```bash
npm run cards
```

## Résumé

`public/resume.pdf` is a one-page A4 CV built from `site.ts`. Rebuild it after changing projects,
roles or skills (the script fails if it spills onto a second page):

```bash
npm run resume
```

## Terminal

The hero accepts `help`, `whoami`, `projects`, `labs`, `stack`, `now`, `contact`,
`writeups`, `cat <name>`, `open <name>` and `clear`, plus `man kelechi`, `neofetch`, `history` and a few it doesn't advertise. Up and Down step through history, Tab completes.
Output is written with `textContent`, so nothing typed is ever parsed as HTML.

## Security headers

`vercel.json` sets a strict Content Security Policy (`'self'` only, no inline scripts or
styles), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` and a
`Permissions-Policy`. `astro.config.mjs` keeps all CSS and JS in files so the CSP never
needs `'unsafe-inline'`. Adding a third-party script, font or embed means updating the CSP.

## Privacy (NDPA)

The site sets no cookies, runs no analytics and has no forms, so it processes no personal
data. If analytics, cookies or a form are ever added, a consent banner and a privacy notice
must ship first, before any data is collected.
