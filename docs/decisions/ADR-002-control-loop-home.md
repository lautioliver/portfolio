# ADR-002 — Control Loop on the home pages

## Status

Accepted (2026-12-26)

Origin: [issue #3](https://github.com/lautioliver/portfolio/issues/3) and the owner's explicit approval of Three.js, scroll animation and the public portrait.

## Context

ADR-001 established static Astro and two locales. The owner wants the portfolio's home to communicate how they work through a single continuous 3D object, rather than a series of unrelated sections. The editorial content, published routes and static hosting remain valuable.

## Decision

1. **Keep static Astro and make Three.js a home-only progressive enhancement.** Use pinned Three.js 0.188.0. No server, new framework, APIs, tracking or client runtime on articles. This amends the prior no-client-JavaScript and no-scroll-animation conventions only for the home experience.
2. **One spatial object, eight layers.** Vertical scroll drives a perspective camera towards a shared origin. Each outer shell recedes before its successor appears. Identity, approach, risk, review, decision, Barrilete, about and contact have distinct mechanisms. Model materials, lighting, depth and the projected labels share a scene; label containers are rounded. The mechanisms are conceptual illustrations, not diagrams of a client's infrastructure.
3. **Progressive enhancement, not content replacement.** Astro renders the approved copy, published case summary, links and portrait in HTML. If JavaScript or rendering is unavailable, the content remains readable in normal document flow. Reduced-motion preferences and the pause control remove continuous motion and smoothing; layer navigation still works. A software renderer provides an alternative where WebGL initialization fails. No new autobiographical claims.
4. **Preserve existing behaviour.** The experience reads only published content. If the featured case is not published, use the original home template. Retain the existing work and notes lists, routes, language links, canonical, hreflang, Open Graph, feeds, sitemap and contact links. The professional portrait is public and all rights reserved.
5. **Bound the enhancement.** Scene code and styles live in `src/experience/control-loop.js` and `src/styles/control-loop.css`. The home component is responsible for accessible semantic markup; editorial content stays in the original content collection.

## Rejected alternatives

- Replacing the static site with the standalone prototype — would duplicate copy, routes and SEO.
- Independent scenes unrelated to one another — would lose the central interaction and obscure the relationship between layers.
- Mandatory WebGL — would make personal information inaccessible on incompatible devices.

## Consequences

- Static hosting remains unchanged. The 3D bundle and portrait add weight only to the home experience.
- GPU rendering and software fallback need device-level validation, particularly short/small screens, keyboard navigation and motion preferences. The software path prioritizes legibility and is less efficient than WebGL.
- The change is delivered through issue #3; merge and deployment remain the owner's decision.
