# Portfolio

Personal site of Ekuma Kelechi Azubuike. Astro, static output, deployed on Vercel.

## Editing content

Everything on the page comes from [`src/data/site.ts`](src/data/site.ts): bio, projects,
labs, roles, links and the footer line. Edit that file and rebuild; no component changes needed.
Open `TODO` comments in it mark details still to confirm.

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

`public/og.png` is rendered from the built hero (needs Playwright with Chromium):

```bash
npm run build && npm run og && npm run build
```

## Terminal

The hero accepts `help`, `whoami`, `projects`, `labs`, `stack`, `now`, `contact`,
`open <name>` and `clear`. Up and Down step through history, Tab completes.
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
