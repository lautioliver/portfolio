# Architecture — Portfolio

> What runs today. If the code says otherwise, the code wins and this file is fixed in the same PR.

A static Astro site with TypeScript ([ADR-001](decisions/ADR-001-static-astro-site.md)). The build writes plain HTML, CSS, fonts, JavaScript for the home experience and XML into `dist/`. There is no server, database or deploy configuration. The home progressively enhances its static content with Three.js ([ADR-002](decisions/ADR-002-control-loop-home.md)); article pages remain script-free.

## Parts

| Part | Where |
|---|---|
| Home copy (intro, Barrilete entry) and UI labels | `src/i18n.ts` |
| Cases and notes, one Markdown file per language | `src/content/cases/`, `src/content/notes/` |
| Content schema | `src/content.config.ts` |
| Reading published content, pairing translations, listing pages | `src/lib/content.ts` |
| Head (canonical, hreflang, Open Graph), header and footer | `src/layouts/Base.astro` |
| Home and article templates | `src/components/Home.astro`, `src/components/Article.astro` |
| Routes, feeds and sitemap | `src/pages/`, `src/lib/feed.ts` |
| Control Loop markup | `src/components/ControlLoop.astro` |
| Scroll, texts, layer menu and pause (loads with the page) | `src/experience/control-loop.js` |
| How the scroll between two steps is shared out, and what text was already lit | `src/experience/reading.js` |
| Painting the words that light up | `src/experience/word-light.js` |
| Key phrase of each layer | `keyPhrases` in `src/i18n.ts`, marked by `src/components/KeyText.astro` |
| The 3D scene, with Three.js (loads after the text) | `src/experience/scene.js` |
| Which parts of the kite are fitted at each scroll step | `src/experience/kite-parts.js` |
| Renderer for devices without WebGL (loads only there) | `src/experience/software-renderer.js` |
| Control Loop styles and public portrait | `src/styles/control-loop.css`, `public/control-loop/` |
| Shared styles, accent colour and fonts (Geist and Geist Mono, from their packages) | `src/styles/global.css` |
| Favicon, share image (`og.png`) and `robots.txt`, copied as they are | `public/` |
| Tests of the built output, and of the Control Loop script | `tests/site.test.mjs`, `tests/control-loop.test.mjs` |

## Flows

- **A page:** a route in `src/pages/` renders a template inside `src/layouts/Base.astro`. English is at `/`, Spanish at `/es/`; cases at `/work/` and `/es/trabajo/`, notes at `/notes/` and `/es/notas/`. The file name is the URL slug.
- **Home experience:** scroll advances through five layers in seven steps (the case has three: risk, review and decision). One kite stays in the scene and gains a part in each layer; the last one shows it complete, tied to the portrait. Between two steps the scene holds, travels, settles, and then the text lights up word by word; it stays lit from then on. The pace is two constants in `src/experience/reading.js`: `WORD_SCROLL` (scroll per word, which also gives each step its height) and `WORDS_PER_SECOND` (speed limit). Only the wheel and touch tie the words to the scroll: arriving by a button, the menu, a link, the keyboard or a reload, the text plays by time once the scene is at rest, and the skipped ones wait. The text is beside the scene in wide windows and below it in narrow ones. The text is laid out first and the 3D arrives after it. Without JavaScript or without any renderer, the same HTML is displayed in normal flow. While paused, or with reduced motion, each step is a still picture with its text lit.
- **Translations:** two entries with the same `key` are one piece; hreflang, the sitemap and the language link come from it.
- **Share image:** `public/og.png` repeats the name, the hero and the accent colour; if any of them changes, the image is redrawn by hand.
- **Publishing a note:** set `draft: false` and add a `date` in both language files. The Notes section, its nav link, the pages, the sitemap entries and the feed items appear with it.
- **Logo:** the header (`src/layouts/Base.astro`) and `apple-touch-icon.png` (180 px, square corners because iOS rounds them) show the logo. `favicon.svg` is its optical variant, with heavier shapes to read at 16 px, and `favicon.ico` (16 and 32 px) is rendered from it. The PNG and the ICO are made by hand: if a drawing changes, so do they.

## Run it locally

The commands are in [`AGENTS.md`](../AGENTS.md). There are no environment variables.

## CI

`.github/workflows/ci.yml` runs `npm ci`, the type check, the tests and the build on pull requests and pushes to `main`, with Node 22.23.4 (the oldest version `engines` allows). It does not deploy. The kit's `docs` workflow checks the documentation and the agent scripts.
