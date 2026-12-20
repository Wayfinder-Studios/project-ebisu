# Agent rules

Before working, read:
- `docs/function-list.md`: V1 scope, roles and business rules.
- `docs/architecture.md`: stack, folder structure and code rules. Follow them.
- `docs/schema.dbml`: the agreed schema, including the CHECK rules in its notes. Once `src/db/schema/` exists, that is the source; update `schema.dbml` in the same PR.

The foundation (app setup, schema, sign-in) comes first. Don't start features before it's merged.

## Scope
- Build only what the function list describes. Section 6 lists what is out of V1.
- If a task conflicts with the function list, ask. Don't silently change either one.
- Keep changes to the task at hand. Don't refactor or reformat unrelated code.

## Safety
- Follow the safeguards in section 5 of the function list. They are not optional.
- Never commit secrets or real buyer data. This repo is public.
- Never edit a migration that is already merged. Add a new one.
- Never reset or delete data in a shared database unless the user asks.

## Shipping
- Branch from `main`. Put the function ID in the PR title: `EB-007 checkout`.
- Never credit an AI tool as a contributor: no `Co-Authored-By` lines in commits, no "Generated with" lines in PRs.
- Report what you tested and what you didn't.
- Say so in the PR if it touches migrations, access rules, money or stock. Those need one teammate's review.
- Tasks are tracked in the team's Google Sheet. Don't add task lists, trackers or meeting notes to this repo.
