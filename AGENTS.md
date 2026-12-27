# Agent rules

Before working, read:
- `docs/function-list.md`: V1 scope, roles and business rules.
- `docs/architecture.md`: stack, folder structure and code rules. Follow them.
- `docs/design-spec.md`: how screens look and behave. Read it before any UI work.
- `docs/schema.dbml`: a readable copy of the schema. The source is `src/db/schema/`; update both in the same PR.

The foundation (app setup, schema, sign-in) comes first. Don't start features before it's merged.

## Scope
- Build only what the function list describes. Section 6 lists what is out of V1.
- If a task conflicts with the function list, ask. Don't silently change either one.
- Keep changes to the task at hand. Don't refactor or reformat unrelated code.
- Keep code comments rare and to one short line. Only explain a why or a risk the code can't show, never what it does.

## Code patterns
Match the existing code. `src/features/orders/order-rules.ts` and its test are the reference.
- **One path to trace:** page → action or `queries.ts` → rules file → database. Actions check access, validate input, call one rule, then redirect or return. Business logic lives in `<topic>-rules.ts`.
- **Rules take `db` or `tx` as the first argument** and never import the database client, so tests can run them.
- **Rules throw expected failures as the feature's error class with a fixed code**, e.g. `OrderError("out_of_stock")`. Actions catch known codes and return a message for the form. Let anything else throw.
- **Never swallow an error.** If you catch an unexpected one, log what failed along with the error: `console.error("Could not save profile:", cause)`. Never log personal data, payment references or secrets.
- **Name things for what they do:** `takeStock`, not `handleStock`. Files use kebab-case, with one action per file.
- **Return early** instead of nesting. Add a helper only when it's reused or makes the caller easier to read.
- **State what callers must guarantee** in one line above the function, e.g. "Call inside a transaction".
- **Put tests beside the file** and name them as behavior: "refuses another shop's products". Check the error code, not only that it failed.

## Frontend patterns
Follow `docs/design-spec.md` for looks and page layouts.
- **Pages stay thin:** check access, load data through `queries.ts`, and render components from `features/<name>/components/`. Move a component to `components/ui/` only when it's generic, with no feature logic.
- **Server components by default.** Add `"use client"` only to the smallest piece that needs state, events or browser APIs. Pass it only the fields it shows, because props reach the browser.
- **Don't fetch data in `useEffect` or copy props into state.** Work values out while rendering. Keep filters, search and tabs in the URL so a screen can be reloaded and shared.
- **Forms call server actions.** Use `useActionState` to show the returned message beside the form and disable the button while pending. Browser checks are only for convenience; the server decides.
- **Use shared components and design tokens:** `Button`, `Badge`, `bg-primary`, `text-destructive`. No raw colors such as `text-red-700`, and no one-off copies of shared components.
- **Handle every state:** empty, pending, error and missing image.
- **Keep it accessible:** real buttons and links, a label on every input, `role="alert"` on errors, and never color alone.
- **Name components for what they show:** `PickupPass` in `pickup-pass.tsx`, one main component per file.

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
