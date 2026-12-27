# Architecture — Portfolio

> What runs today. If the code says otherwise, the code wins and this file is fixed in the same PR.

A static Astro site with TypeScript ([ADR-001](decisions/ADR-001-static-astro-site.md)). The build writes plain HTML, CSS, fonts and XML into `dist/`. There is no server, database, client-side JavaScript or deploy configuration.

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
| Styles (one file) and fonts (Geist, from the package) | `src/styles/global.css` |
| Favicon, share image (`og.png`) and `robots.txt`, copied as they are | `public/` |
| Tests of the built output | `tests/site.test.mjs` |

## Flows

- **A page:** a route in `src/pages/` renders a template inside `src/layouts/Base.astro`. English is at `/`, Spanish at `/es/`; cases at `/work/` and `/es/trabajo/`, notes at `/notes/` and `/es/notas/`. The file name is the URL slug.
- **Translations:** two entries with the same `key` are one piece; hreflang, the sitemap and the language link come from it.
- **Share image:** `public/og.png` repeats the name and the hero; if either changes, the image is redrawn by hand.
- **Publishing a note:** set `draft: false` and add a `date` in both language files. The Notes section, its nav link, the pages, the sitemap entries and the feed items appear with it.

## Run it locally

The commands are in [`AGENTS.md`](../AGENTS.md). There are no environment variables.

## CI

`.github/workflows/ci.yml` runs `npm ci`, the type check, the tests and the build on pull requests and pushes to `main`, with Node 22.23.4 (the oldest version `engines` allows). It does not deploy. The kit's `docs` workflow checks the documentation and the agent scripts.
