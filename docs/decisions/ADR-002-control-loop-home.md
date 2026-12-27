# ADR-002 — Control Loop on the home pages

## Status

Superseded by [ADR-005](ADR-005-editorial-home.md) (2026-12-27). Accepted on 2026-12-26.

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

## Amendment 2026-12-27

The owner approved a new version of this experience and chose it over the first one. These points replace what the Decision says about them; the rest stands.

1. **Five layers, not eight:** identity, approach, the case, Barrilete, and about with contact. The case is one scene with three scroll steps (risk, review, decision), so the journey has seven steps and ends about six screens down instead of eight. The Work list shows the featured case by its title only, because the layer already tells its summary.
2. **One object from start to end: a kite ("barrilete").** It stays at the origin and each layer fits a part of it: frame, spars, upper sail, lower sail, and finally tail and string, which reaches the portrait. This replaces the concentric shells and the final nucleus. The mechanisms of each layer work on the kite and leave.
3. **The layer menu is the only progress control.** There is no counter, progress bar or arrows; the scroll hint belongs to the first layer.
4. **One accent colour for the whole site,** the orange `#f3a573`. Green is only used inside the scenes, for "verified".
5. **The text does not wait for the 3D.** A small script lays out the page and Three.js loads after it, in its own file; the software renderer is a third file, requested only without WebGL. If neither renderer works, the page returns to the plain content.
6. **While paused, or with reduced motion, there is no camera travel:** each step is a still picture.
7. **Small mono text uses Geist Mono,** self-hosted from `@fontsource-variable/geist-mono`.

8. **The text goes beside the scene where there is room** (landscape, from 1000 px wide, and phones on their side): on the left, left-aligned and larger, with the kite on the right. Elsewhere it stays below the scene, in the same type style.
9. **The words of each explanation light up with the scroll,** the current one in the accent colour, and one key phrase per layer keeps that colour. It starts when the layer has settled, takes the same scroll per word in every layer, and never goes faster than a reading pace, so a flick does not light a paragraph at once. Whoever goes on finds the text complete before it fades; it never dims again. Whoever arrives by a button, the menu, a link or the keyboard, or opens the page on a layer, sees it too: it starts when the scene comes to rest and runs by time, without more scroll. The texts that a jump skips keep it for when the reader reaches them. It is complete at once only with reduced motion, paused, without JavaScript, without a renderer or without the Custom Highlight API.
10. **The words are painted, not split.** The CSS Custom Highlight API colours ranges of the paragraphs, so screen readers, selection and copying get normal text. A browser without that API shows the text lit.

The scene code is now several files in `src/experience/`, not only `control-loop.js`.

## Amendment 2026-12-27: the Work list

The owner decided that the Work list shows the summary of every case, also of the featured one. This replaces the last sentence of point 1 above; the layer does not change.
