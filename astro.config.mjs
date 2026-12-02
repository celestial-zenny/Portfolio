// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: "https://zennychukwu.vercel.app",
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/404') })],

  markdown: {
    // Highlighters inject inline style attributes, which the CSP blocks.
    // Code blocks are styled from global.css instead.
    syntaxHighlight: false,
  },

  build: {
    // Keep every stylesheet and script as a file so the Content Security
    // Policy in vercel.json can stay strict ('self' only, no inline code).
    inlineStylesheets: 'never',
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
    },
  },
});
