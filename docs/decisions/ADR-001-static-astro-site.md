# ADR-001 — Static Astro site with two locales

## Status

Accepted (2026-12-26)

Origin: the owner's brief for the minimal version of lautioliver.com.

## Context

The repo had only a README. The site needs a home, case pages and notes in two languages, with no forms and no server logic.

## Decision

1. **The site is static Astro with TypeScript.** The build produces plain HTML and CSS; there is no server and no database.
2. **English is served at `/`, Spanish at `/es/`.** These URLs are public: changing them breaks links and feeds.
3. **Dark mode only,** with no theme switch.
4. **Contact is links** (email and GitHub). There is no form.

## Rejected alternatives

- None were recorded in the brief.

## Consequences

- Any host of static files can serve the build.
- Anything that needs a server (a form, search on the server) needs a new decision.
