# Agent rules

Before working, read:
- `docs/function-list.md`: V1 scope, roles and business rules.
- `docs/architecture.md`: stack, folder structure and code rules. Follow them.
- `docs/schema.dbml`: a readable copy of the schema. The source is `src/db/schema/`; update both in the same PR.

The foundation (app setup, schema, sign-in) comes first. Don't start features before it's merged.

## Scope
- Build only what the function list describes. Section 6 lists what is out of V1.
- If a task conflicts with the function list, ask. Don't silently change either one.
- Keep changes to the task at hand. Don't refactor or reformat unrelated code.
- Keep code comments rare and to one short line. Only explain a why or a risk the code can't show, never what it does.

## Safety
- Follow the safeguards in section 5 of the function list. They are not optional.
- Never commit secrets or real buyer data. This repo is public.
- Never edit a migration that is already merged. Add a new one.
- Never reset or delete data in a shared database unless the user asks.

## Shipping
- Use gitflow: `hotfix/*` branches from `main`; `feature/*`, `fix/*`, `refactor/*` and `release/*` branch from `develop`. Open the PR against the branch you started from, except `release/*`, which goes to `main`. Merge releases and hotfixes back into `develop`. Title PRs `type(task ID): brief description`, e.g. `feature(T-04): order rules`, and fill in `.github/pull_request_template.md` for the body.
- Never credit an AI tool as a contributor: no `Co-Authored-By` lines in commits, no "Generated with" lines in PRs.
- Report what you tested and what you didn't.
- Say so in the PR if it touches migrations, access rules, money or stock. Every PR to `main` or `develop` needs approval from Jamir, Xyryll, Dohn or the project account (`projectebisumail-prog`).
- Tasks are tracked in the team's Google Sheet. Don't add task lists, trackers or meeting notes to this repo.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
