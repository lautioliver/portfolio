# ADR-005 — Editorial home, without client-side JavaScript

## Status

Accepted (2026-12-27)

Origin: the owner approved the editorial design and its adjustments in the chat on 2026-12-27. There is no issue. It supersedes [ADR-002](ADR-002-control-loop-home.md).

## Context

The home was a 3D journey through five layers, with Three.js and scroll. The owner chose an editorial design in its place: large type, the portrait, a copper block for Barrilete and a diagram for each case, all readable at once.

## Decision

1. **The editorial home replaces the 3D journey completely.** The scene, its scripts, the pause control and the `three` dependency are gone.
2. **The home has no client-side JavaScript and no scroll animation.** The only script of the site is the string of the 404 page. Another one needs a new decision.
3. **Hovering never gives information that is not already there,** and its transitions respect reduced motion.
4. **Every page shares the style:** the same type (Geist and Geist Mono), dark ground and one accent colour, `#f3a573`. The copper block uses a lighter and a deeper tone of that accent.
5. **What was public stays:** addresses, anchors (`#work`, `#notes`, `#contact` and their Spanish ones), feeds, metadata and the address of the portrait. `#work` is now Barrilete, and the cases follow it under `#engineering`.
6. **The kite stays as a picture,** the same one of the 404 page.

## Rejected alternatives

- **Keeping the 3D journey** — the owner chose the editorial design over it.
- **The static mockup as it was** — it was a page in Spanish with its own copy of the texts; the home reads the texts and the published content of the site.

## Consequences

- The home no longer downloads Three.js: about 600 KB of JavaScript before compression.
- The pictures of the kite cannot be rendered again from the current code; the scene is in the history of the repository.
- Rules 1 and 2 of ADR-001 (static site, two languages) and ADR-003 do not change.
