# ADR-004 — One engineering section, and the pieces keep their addresses

## Status

Accepted (2026-12-27)

Origin: the owner approved the section, and then this decision and rule 3, in the chat on 2026-12-27. There is no issue.

## Context

There was one case and one note, reachable only from the home, with no page that listed them. Their addresses are public and search engines are indexing them.

## Decision

1. **One section gathers both kinds:** `/engineering/` in English and `/es/ingenieria/` in Spanish. It lists the notes as "technical articles" and the cases as "case studies".
2. **The section is an index, not a new home for the pieces.** Cases stay at `/work/` and `/es/trabajo/`, notes at `/notes/` and `/es/notas/`, and new ones go on using those paths.
3. **The menu links the section, not the notes.** "Notes" / "Notas" leaves the menu of every page, because the section already lists them. The Notes section of the home, with its anchors `#notes` and `#notas`, the note pages and the feeds stay.

## Rejected alternatives

- **Two sections, one per kind** — the owner chose a single one.
- **Moving the pieces under `/engineering/`** — it changes addresses that are already indexed.

## Consequences

- The section has two more public addresses: changing them breaks links, like the others (ADR-001, rule 2).
- The address of a piece does not start with the one of the section that lists it.
