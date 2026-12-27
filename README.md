# lautioliver.com

Personal site of Lautaro Oliver. Work in progress.

## License

- **Code:** [MIT](LICENSE).
- **Texts:** all rights reserved, not covered by the MIT license. That is everything written in [`src/content/`](src/content/LICENSE.md), the site copy in `src/i18n.ts` (hero, intro and Barrilete summary) and the same words where they appear in `public/og.png`.
- **Portrait:** `public/control-loop/lauti-portrait.webp` is all rights reserved, excluded from the MIT license.
- **Logo:** the Control Loop symbol, wherever it appears, is all rights reserved, excluded from the MIT license. That includes its drawing in `src/layouts/Base.astro`, the icons `public/favicon.svg`, `public/favicon.ico` and `public/apple-touch-icon.png`, and the optical variant used in the favicon.
- **Three.js:** MIT, distributed with its package license.
- **Fonts:** Geist and Geist Mono keep their own license, the [SIL Open Font License 1.1](https://openfontlicense.org/), shipped with the `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` packages.

## Development

Node 22.23.4 or later.

```bash
npm ci
npm run dev      # local server
npm run check    # type check
npm test         # build and check the output
npm run build    # production build into .amplify/
```

CI runs the type check, the tests and the build on every pull request and push to `main`.

How it is put together: [docs/architecture.md](docs/architecture.md).
