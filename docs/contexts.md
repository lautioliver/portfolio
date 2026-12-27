# Contexts — Portfolio

> The bounded contexts of the project. In this profile the table is the whole map: there is no `contexts` section in `agents-map.json`.

| Context | Responsibility | Own terms | Depends on | Code paths |
|---|---|---|---|---|
| Site | What is published, in which language and at which URL | case, note, engineering section, topic, draft, locale, layer, step, key phrase, kite, lost kite ([glossary](glossary.md)) | none | `src/`, `public/`, `tests/` |

A dependency between contexts that is not in this table needs an ADR.
