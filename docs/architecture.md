# Architecture — Portfolio

> What runs today. If the code says otherwise, the code wins and this file is fixed in the same PR.

A static Astro site with TypeScript ([ADR-001](decisions/ADR-001-static-astro-site.md)), published on AWS Amplify (Gen 3). The build writes plain HTML, CSS, fonts, JavaScript and XML, and one server function that only answers unknown addresses, and `/_image` with a plain 404 ([ADR-003](decisions/ADR-003-amplify-adapter-for-the-404.md)). The Amplify adapter leaves both in `.amplify/` (`static/` and `compute/`), the folder that `amplify.jsonc` publishes; `dist/` is an intermediate step. There is no database. The home progressively enhances its static content with Three.js ([ADR-002](decisions/ADR-002-control-loop-home.md)); article pages remain script-free.

## Parts

| Part | Where |
|---|---|
| Home copy (intro, Barrilete entry) and UI labels | `src/i18n.ts` |
| Cases and notes, one Markdown file per language | `src/content/cases/`, `src/content/notes/` |
| Content schema | `src/content.config.ts` |
| Topics of the notes, with their name in each language | `topics` in `src/i18n.ts` |
| Reading published content, pairing translations, reading time, listing pages | `src/lib/content.ts` |
| Head (canonical, hreflang, Open Graph), header and footer | `src/layouts/Base.astro` |
| Home, engineering section and article templates | `src/components/Home.astro`, `src/components/Engineering.astro`, `src/components/Article.astro` |
| Kind, date, topic and reading time of a piece, in one line | `src/components/PieceMeta.astro` |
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
| Page of unknown addresses, its string and its styles | `src/pages/404.astro`, `src/experience/lost-kite.js`, `src/styles/lost-kite.css` |
| Pictures of the kite and its tail for that page | `src/assets/lost-kite/` |
| What Amplify publishes | `amplify.jsonc` |
| What keeps `/_image` closed (404) | `src/image-endpoint.ts`, set in `astro.config.mjs` |
| Shared styles, accent colour and fonts (Geist and Geist Mono, from their packages) | `src/styles/global.css` |
| Favicon, share image (`og.png`) and `robots.txt`, copied as they are | `public/` |
| Tests of the built output and its server function, of the Control Loop script, and of the string of the 404 page | `tests/site.test.mjs`, `tests/control-loop.test.mjs`, `tests/lost-kite.test.mjs` |

## Flows

- **A page:** a route in `src/pages/` renders a template inside `src/layouts/Base.astro`. English is at `/`, Spanish at `/es/`; cases at `/work/` and `/es/trabajo/`, notes at `/notes/` and `/es/notas/`; the section that lists both at `/engineering/` and `/es/ingenieria/` ([ADR-004](decisions/ADR-004-one-engineering-section.md)). The file name is the URL slug.
- **Engineering section:** it lists the published notes ("Technical articles") and the cases ("Case studies"), newest first; a kind with nothing published is left out. Its intro is the last paragraph of the home intro. The menu of every page, the end of the home and every note and case link to it. The menu has no link of its own for the notes: they are in this section, and in the Notes section of the home (`#notes`, `#notas`).
- **An article page:** under the title it says its kind, date and topic (notes only) and its reading time, counted at build time at 200 words per minute. A case opens with a card that shows its `summary`, so the text of the file does not repeat it. With three or more `##` headings the page has a table of contents, beside the text in wide windows and above it in narrow ones.
- **Home experience:** scroll advances through five layers in seven steps (the case has three: risk, review and decision). One kite stays in the scene and gains a part in each layer; the last one shows it complete, tied to the portrait. Between two steps the scene holds, travels, settles, and then the text lights up word by word; it stays lit from then on. The pace is two constants in `src/experience/reading.js`: `WORD_SCROLL` (scroll per word, which also gives each step its height) and `WORDS_PER_SECOND` (speed limit). Only the wheel and touch tie the words to the scroll: arriving by a button, the menu, a link, the keyboard or a reload, the text plays by time once the scene is at rest, and the skipped ones wait. The text is beside the scene in wide windows and below it in narrow ones. The text is laid out first and the 3D arrives after it. Without JavaScript or without any renderer, the same HTML is displayed in normal flow. While paused, or with reduced motion, each step is a still picture with its text lit.
- **An unknown address:** Amplify looks for a file; if there is none, the server function renders `src/pages/404.astro` with status 404, in Spanish under `/es/` and in English elsewhere. A client that does not accept HTML gets plain text. The kite drifts away for less than 5 seconds and stops. It has a message, the kite and one link, to the home of that language, with no menu or footer (`bare` in `Base.astro`); the script delays the link 1.3 seconds to pull the kite back by its string, and leaves it alone with reduced motion, on a second click or when it opens a new tab. The page does not load Three.js: the kite and its tail are two stills of the home scene (`buildKite` and `lights` in `scene.js`, with a longer tail and a loose string), rendered once with a transparent background. If the kite of the home changes, they are redrawn by hand; the two positions they fix, the tail joint and the end of the string, are percentages in `lost-kite.css`.
- **Translations:** two entries with the same `key` are one piece; hreflang, the sitemap and the language link come from it.
- **Site name in search:** the home at `/`, and no other page, carries a JSON-LD `WebSite` block (`src/layouts/Base.astro`) that suggests `SITE_NAME` to search engines; Google does not read a site name from a subdirectory such as `/es/`.
- **Share image:** `public/og.png` repeats the logo, the name, the hero and the accent colour; if any of them changes, the image is redrawn by hand.
- **Publishing a case:** add the file in both languages and put its `key` first in `caseOrder` (`src/lib/content.ts`): cases have no date, and that list is their order in the section and in the home.
- **Publishing a note:** set `draft: false` and add a `date` and a `topic` in both language files. A new topic is added first to `topics` in `src/i18n.ts`. The Notes section of the home, the entry in the engineering section, the pages, the sitemap entries and the feed items appear with it.
- **Logo:** the header (`src/layouts/Base.astro`) and `apple-touch-icon.png` (180 px, square corners because iOS rounds them) show the logo. `favicon.svg` is its optical variant, with heavier shapes to read at 16 px, and `favicon.ico` (16 and 32 px) is rendered from it. The PNG and the ICO are made by hand: if a drawing changes, so do they. The links to the three files carry a version (`icons` in `Base.astro`, `?v=2` today), because browsers keep an icon for a long time: whoever changes an icon bumps it.

## Run it locally

The commands are in [`AGENTS.md`](../AGENTS.md). There are no environment variables.

## CI

`.github/workflows/ci.yml` runs `npm ci`, the type check, the tests and the build on pull requests and pushes to `main`, with Node 22.23.4 (the oldest version `engines` allows). It does not deploy. The kit's `docs` workflow checks the documentation and the agent scripts.
