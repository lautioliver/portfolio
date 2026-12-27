# Glossary — Portfolio

> Domain words that do not change. One per row.

| Term | Definition | Name in the code |
|---|---|---|
| case | A written account of one piece of work, without naming the client | `cases` collection |
| note | A short article of the owner's | `notes` collection |
| engineering section | The page that lists every published note, as "technical articles", and every case | `Engineering.astro`, `engineeringPath` |
| topic | What a note is about; one per note, from a closed list | `topic`, `topics` |
| draft | An entry that is written but must not be built or listed | `draft`, `published` |
| locale | The language of a page: `en` (at `/`) or `es` (at `/es/`) | `Locale` |
| key phrase | The words of the "My approach" text of the home that have the accent colour | `keyPhrase` |
| area | What a case is about, in the home: "Security", "Business rules" | `area` in `caseExtras` |
| diagram | The small drawing of a case in the home: one or two things that lead to another | `Diagram`, `CaseDiagram.astro` |
| illustration | The drawing inside a case, before and after its decision, with a caption and a text equivalent | `Illustration`, `CaseIllustration.astro` |
| kite | The picture of Barrilete ("barrilete" is a kite), in the home and in the 404 page | `src/assets/lost-kite/` |
| lost kite | The page of any unknown address: a message, the kite that got away and one link home | `lost`, `src/pages/404.astro` |
| encargado | The Orca bot of a project that proposes which issues to launch and, with the person's "yes", starts Orca workers that follow `implement-issue` and `review-pr` in the kit's worktrees (ADR-009) | skill `encargado`, bot «Encargado <project>» |

A term that is not here is proposed in the PR that introduces it.
