# ADR-003 — One server function, for the page of unknown addresses

## Status

Accepted (2026-12-27)

Origin: the owner approved a page for unknown addresses and trying the official Amplify adapter for Astro on 2026-12-27, and `amplify.jsonc` for its pull request on the same day. There is no issue. Merging that pull request is what puts it in production.

## Context

The site is published on AWS Amplify (Gen 3) as static files. There, an address that is not a file gets a 9-byte `Not Found`, "even if your build includes a `404.html`", and the page of unknown addresses has to come from the framework through its adapter ([AWS documentation](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.md), read on 2026-12-27). `spa_fallback` answers 200 with the home, so search engines would take every wrong address for a page.

## Decision

1. **The site uses the official adapter, `@aws-amplifygen3/adapter-astro`, and `amplify.jsonc` publishes what it writes, `.amplify/`.** This amends rule 1 of ADR-001 ("there is no server") only for the next point.
2. **The 404 page is the only page rendered on the server.** The function also answers `/_image`, only to say no (rule 6). Every other page, the feeds and the sitemap are still built once and served as files. Another page on the server needs a new decision.
3. **The 404 page does not read the content collections.** Whatever a server page reads travels in the server function, drafts included. That is why the other pages tell `Base.astro` whether there are notes, instead of the layout looking for them.
4. **The page never writes the requested address,** and it answers with `Cache-Control: no-store`, `noindex` and no canonical.
5. **`trailingSlash` is `"ignore"`.** With `"always"` the adapter redirects `/es` to `/es/` and `/zz` to `/zz/` before answering; until now both forms of a page answered 200. Canonical addresses still end in a slash.
6. **`/_image` is closed.** By default the adapter opens an image optimizer there: `/_image?url=/og.png&w=640&q=75` answered 200 to anyone, with work the plan pays for, and the site does not use it. The site declares its own image endpoint (`src/image-endpoint.ts`), so the adapter does not publish the optimizer and the address answers a plain `Not Found` with status 404, as before the adapter. An image that needs resizing on request needs a new decision.

## Rejected alternatives

- **`spa_fallback`** — answers 200 with the home page.
- **A prerendered 404 page with the adapter** — without a page that needs the server, the adapter emits no server function, and Amplify goes back to `Not Found`.
- **Changing the output folder in the AWS console** — it is one setting for the whole app, so it would also change the next deploy of `main`.

## Consequences

- An unknown address gets a page in its language, with status 404.
- Each request to an unknown address runs the function. Its time counts against the compute allowance of the Amplify plan, shared with the builds. If it runs out, the function pauses and new builds are blocked until the next month.
- The adapter sets the cache of the published files and documents no option for it: pages, `robots.txt`, icons and images outside `/_astro/` go from `max-age=3` to `max-age=3600`. A visitor who comes back within an hour can see the page from before a deploy; the owner accepted it on 2026-12-27. Files in `/_astro/`, whose names change with their content, go to one year.
- The adapter and its dependencies are installed to build the site. One of them, `tar`, has open advisories (`npm audit`); it runs only during the build.
- Going back is removing the adapter, `amplify.jsonc` and `prerender = false`: the site is again a folder of static files, without a page for unknown addresses.

## Amendment 2026-12-27

[ADR-004](ADR-004-one-engineering-section.md) takes the notes out of the menu, so the pages no longer tell `Base.astro` whether there are notes. Rule 3 stands: neither the 404 page nor that layout reads the content collections.
