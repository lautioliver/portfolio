# Architecture — Portfolio

> What runs today. If the code says otherwise, the code wins and this file is fixed in the same PR.

A static Astro site with TypeScript ([ADR-001](decisions/ADR-001-static-astro-site.md)), published on AWS Amplify (Gen 3). The build writes plain HTML, CSS, fonts and XML, and one server function that only answers unknown addresses, and `/_image` with a plain 404 ([ADR-003](decisions/ADR-003-amplify-adapter-for-the-404.md)). The Amplify adapter leaves both in `.amplify/` (`static/` and `compute/`), the folder that `amplify.jsonc` publishes; `dist/` is an intermediate step. There is no database. No page runs JavaScript in the browser except the 404 one ([ADR-005](decisions/ADR-005-editorial-home.md)).

## Parts

| Part | Where |
|---|---|
| Home copy (hero, intro) and UI labels | `src/i18n.ts` |
| Area and diagram of each case in the home | `caseExtras` in `src/i18n.ts`, drawn by `src/components/CaseDiagram.astro` |
| Addresses of the products the home names | `PRODUCTS` in `src/i18n.ts` |
| Illustration inside each case | `illustrations` in `src/i18n.ts`, drawn by `src/components/CaseIllustration.astro` with `src/styles/illustration.css` |
| Cases and notes, one Markdown file per language | `src/content/cases/`, `src/content/notes/` |
| Content schema | `src/content.config.ts` |
| Topics of the notes, with their name in each language | `topics` in `src/i18n.ts` |
| Reading published content, pairing translations, reading time, listing pages | `src/lib/content.ts` |
| Head (canonical, hreflang, Open Graph), header and footer | `src/layouts/Base.astro` |
| Home, engineering section and article templates | `src/components/Home.astro`, `src/components/Engineering.astro`, `src/components/Article.astro` |
| Kind, date, topic and reading time of a piece, in one line | `src/components/PieceMeta.astro` |
| Routes, feeds and sitemap | `src/pages/`, `src/lib/feed.ts` |
| Logo | `src/components/Logo.astro` |
| Styles of the home, and the public portrait | `src/styles/home.css`, `public/control-loop/lauti-portrait.webp` |
| Page of unknown addresses, its string and its styles | `src/pages/404.astro`, `src/experience/lost-kite.js`, `src/styles/lost-kite.css` |
| Pictures of the kite and its tail, for that page and the home | `src/assets/lost-kite/` |
| What Amplify publishes | `amplify.jsonc` |
| What keeps `/_image` closed (404) | `src/image-endpoint.ts`, set in `astro.config.mjs` |
| Shared styles, accent colour and fonts (Geist and Geist Mono, from their packages) | `src/styles/global.css` |
| Icons, share image (`og.png`) and `robots.txt`, copied as they are | `public/` |
| Tests of the built output and its server function, and of the string of the 404 page | `tests/site.test.mjs`, `tests/lost-kite.test.mjs` |

## Flows

- **A page:** a route in `src/pages/` renders a template inside `src/layouts/Base.astro`. English is at `/`, Spanish at `/es/`; cases at `/work/` and `/es/trabajo/`, notes at `/notes/` and `/es/notas/`; the section that lists both at `/engineering/` and `/es/ingenieria/` ([ADR-004](decisions/ADR-004-one-engineering-section.md)). The file name is the URL slug.
- **Engineering section:** it lists the published notes ("Technical articles") and the cases ("Case studies"), newest first; a kind with nothing published is left out. Its intro is the last paragraph of the home intro. The menu of every page, the end of the home and every note and case link to it. The menu has no link of its own for the notes: they are in this section, and in the notes section of the home (`#notes`, `#notas`).
- **An article page:** under the title it says its kind, date and topic (notes only) and its reading time, counted at build time at 200 words per minute. A case opens with a card that shows its `summary`, so the text of the file does not repeat it. With three or more `##` headings the page has a table of contents, beside the text in wide windows and above it in narrow ones.
- **Home:** one static page in five parts: the name with the portrait, "My approach", Barrilete (`#work`, `#trabajo`), the cases (`#engineering`, `#ingenieria`) and the notes (`#notes`, `#notas`), which are left out when there are none. The footer of every page is the contact (`#contact`, `#contacto`). Each paragraph of `intro` appears once: the first under the name, the second in "My approach", the third in Barrilete and the last beside "Engineering". There is no JavaScript, and nothing moves with the scroll; hovering only changes decoration.
- **Diagram of a case:** in the home, a case can show its area and a small drawing. Add its `key` to `caseExtras` in `src/i18n.ts`, in both languages: `area`, and `diagram` with `from` (one thing, or two that join), `to` (where they lead, one to three words) and `locked: true` if it stops there. The drawing is decorative, so the summary has to say the same. A case without `diagram`, or that is not in the list, is shown with its title in that place. A drawing of another shape goes in `CaseDiagram.astro`.
- **Illustration of a case:** inside its page, a case can have one drawing that explains it, at the end of one section. Add its `key` to `illustrations` in `src/i18n.ts`, in both languages: `section` (the `id` of that section's heading, which is not the same in each language: `decision`, `decisión`), `panels` (a title and rows of one or two boxes; each row leads to the next), `caption` and `text`, the same in words for screen readers, which do not read the drawing. A box can have a `tag`, the small line over it, and `key: true` marks what the decision adds. The Markdown file does not change. A section that does not exist fails the build, and a case that is not in the list is shown without a drawing. It says only what the case says, and it is copy: the owner approves it.
- **An unknown address:** Amplify looks for a file; if there is none, the server function renders `src/pages/404.astro` with status 404, in Spanish under `/es/` and in English elsewhere. A client that does not accept HTML gets plain text. The kite drifts away for less than 5 seconds and stops. It has a message, the kite and one link, to the home of that language, with no menu or footer (`bare` in `Base.astro`); the script delays the link 1.3 seconds to pull the kite back by its string, and leaves it alone with reduced motion, on a second click or when it opens a new tab. The kite and its tail are two pictures, the same as in the home, rendered once with a transparent background from the 3D scene the home had until ADR-005 (its `scene.js`, in commit `d9a7157`). If they change, two positions change with them: the tail joint and the end of the string, are percentages in `lost-kite.css`.
- **Translations:** two entries with the same `key` are one piece; hreflang, the sitemap and the language link come from it.
- **Site name in search:** the home at `/`, and no other page, carries a JSON-LD `WebSite` block (`src/layouts/Base.astro`) that suggests `SITE_NAME` to search engines; Google does not read a site name from a subdirectory such as `/es/`.
- **Share image:** `public/og.png` repeats the logo, the name, the hero and the accent colour; if any of them changes, the image is redrawn by hand.
- **Publishing a case:** add the file in both languages and put its `key` first in `caseOrder` (`src/lib/content.ts`): cases have no date, and that list is their order in the section and in the home. Its area and diagram in the home are optional (see "Diagram of a case").
- **Publishing a note:** set `draft: false` and add a `date` and a `topic` in both language files. A new topic is added first to `topics` in `src/i18n.ts`. The notes section of the home, the entry in the engineering section, the pages, the sitemap entries and the feed items appear with it.
- **Logo:** the header, the seal of the portrait (`src/components/Logo.astro`) and `apple-touch-icon.png` (180 px, square corners because iOS rounds them) show the logo. `favicon.svg` is its optical variant, with heavier shapes to read at 16 px, and `favicon.ico` (16, 32 and 48 px) and `icon-192.png` are rendered from it. That PNG is for Google Search, which does not list SVG among its formats and asks for more than 48 px at an address that does not change. The PNG files and the ICO are made by hand: if a drawing changes, so do they. The links to the four files carry a version (`icons` in `Base.astro`, `?v=2` today), because browsers keep an icon for a long time: whoever changes an icon bumps it.

## Run it locally

The commands are in [`AGENTS.md`](../AGENTS.md). There are no environment variables.

## CI

`.github/workflows/ci.yml` runs `npm ci`, the type check, the tests and the build on pull requests and pushes to `main`, with Node 22.23.4 (the oldest version `engines` allows). It does not deploy. The kit's `docs` workflow checks the documentation and the agent scripts.
