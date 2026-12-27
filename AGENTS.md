# AGENTS.md — Portfolio

Context for agents and people who touch this repo. `CLAUDE.md` only imports this file.

## What it is

The personal site of Lautaro Oliver (https://lautioliver.com): who they are, their work and their notes, in English (`/`) and Spanish (`/es/`), for anyone who wants to know how they work.

How it is built today: `docs/architecture.md`. Decisions that are hard to revert: `docs/decisions/`.

## Stack and commands

Static site: Astro with TypeScript, plain CSS, Markdown content collections. No database; the only server code is the page of unknown addresses, through the Amplify adapter (ADR-003). Client-side JavaScript is permitted only for the progressive Control Loop home experience, with Three.js (ADR-002), and for the string of the 404 page. Node 22.23.4 or later, npm.

```bash
npm ci            # install from the lockfile
npm run dev       # local server
npm run check     # type check (astro check); there is no linter
npm test          # builds the site into temporary folders and checks the output (node:test)
npm run build     # production build into .amplify/
```

CI (`.github/workflows/ci.yml`) runs `ci`, `check`, `test` and `build` on pull requests and pushes to `main`.

## Code conventions

- **Copy belongs to the owner.** The Spanish texts are approved: use them verbatim. Do not write new copy, metrics or experience; agents add UI labels only, and a translation needs the owner's read before it is treated as approved.
- **Two licenses:** the code is MIT (`LICENSE`); the texts in `src/content/` and the site copy are all rights reserved. The professional portrait and the logo (symbol, icons and optical variant) are all rights reserved. Fonts and Three.js keep their own licenses.
- **Case studies stay anonymous:** no client or company name, payment provider, dates, PR numbers or code, in the page, the repo, commits or PRs. Exception: the owner's own public projects may be named.
- **Drafts never ship.** `draft: true` entries are left out of pages, home, sitemap and RSS; read content only through `src/lib/content.ts`.
- **Every page exists in both languages,** with the same `key`; canonical, hreflang and Open Graph come from `src/layouts/Base.astro`. UI labels live in `src/i18n.ts`.
- **Dark mode only,** no theme switch, no analytics, no scroll animations outside the approved Control Loop home experience (ADR-002). Target WCAG 2.2 AA.

**Always** (a rule of the kit, it stays when the TODO above is filled in):
- Domain terms: use the words of `docs/glossary.md` in code, issues and PRs. A dependency between contexts that is not in the table of `docs/contexts.md` needs an ADR; while that table is still `TODO` there is nothing to check. While the glossary is still `TODO`, propose the terms in the PR that introduces them instead of blocking (`docs/decisions/kit/ADR-003-minimal-ddd-glossary-and-contexts.md`).

## Agent autonomy

**Can do on its own:** change code and tests within what the issue asks, internal refactors, update docs, open PRs (never merge them).

**Must ask first** (that the issue asks for it is not the approval: it takes a "yes" from a person in the chat or in a comment of theirs on the issue or the PR): change the database schema, add or remove dependencies, touch auth or secrets, change an API that others use, touch deploy or CI, widen the scope of the issue.

**Never:** run migrations or delete data outside local, put secrets in the repo, disable tests or checks to make something pass, merge PRs, create tags or publish releases without an explicit request.

A hook (`scripts/agents/guardrails.py`, in `.claude/settings.json`) stops merging, approving PRs, pushing to trunk branches, tags, releases and `--no-verify` before they run. In Codex, Copilot and Cursor it is registered by `.codex/hooks.json`, `.github/hooks/guardrails.json` and `.cursor/hooks.json`. If it stops you, do not look for another way: ask the person to run it themselves (in Claude Code, with `! <command>`). Changing the hook, the script or those registrations requires asking first.

Sensitive paths of this project: content schema `src/content.config.ts`, public URL and routing `astro.config.mjs`, CI `.github/workflows/`, deploy `amplify.jsonc`. There is no database or auth.

### If it touches the database

Before writing the migration, show it and get it approved: current schema → desired, whether the deployed code keeps working, how the existing data is filled in and **how to roll back**. Dropping or renaming columns in use goes in two PRs: first the new one, then remove the old one.

## GitHub

Details in `docs/github-naming-convention.md`.

- **Branch:** Only permanent branch `main`: working PRs go straight to `main`. Names `<type>/<issue-no>-<description>`; if an agent creates it, `claude/<issue-no>-<description>` (or `claude/<type>/<issue-no>-<description>` if `.agent-kit.json` has `"agent_branch_type": true`; see `docs/github-naming-convention.md` §1).
- **Commits and PRs:** `<type>: <description>` in the imperative and lowercase, with the description in English (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`). PR body with `.github/pull_request_template.md` and `Closes #n`.
- **Labels:** one `type:` per issue and PR; `priority:` only on issues. Only those in `.github/labels.yml`.
- **Team:** new issues are assigned on their own to a member (by area and load). The team is changed with `/add-member` and `/remove-member`; do not edit the file by hand. Assigned = owner; in progress = with an open PR.
- **Issues:** with the `create-issue` skill. **Implement:** `/implement-issue <n>`. **Bugs:** `debug` skill.

## Docs

- `docs/README.md` — index
- `docs/architecture.md` — what runs today (if it does not match the code, the code wins and this gets fixed)
- `docs/glossary.md` — the domain terms, in the words the code uses (ADR-003)
- `docs/contexts.md` — the bounded contexts and what each one depends on (ADR-003)
- `docs/decisions/` — ADRs
- `docs/github-naming-convention.md` — branches, commits, PRs, labels
