# Architecture

**Status:** Agreed 2026-12-20. The schema is in `src/db/schema/`, with a readable copy in [`schema.dbml`](schema.dbml) ([diagram](https://dbdiagram.io/d/6b277d90458fa74b31121c36)). Scope and business rules live in [`function-list.md`](function-list.md).

Ebisu is one Next.js app, organized by feature, with one Postgres database.

## Stack

| Need | Choice |
|---|---|
| App | Next.js (App Router), TypeScript, Server Actions |
| Hosting | Vercel |
| Database | Supabase Postgres: one dev project, one production |
| Queries and migrations | Drizzle, latest stable release (not the 1.0 release candidate) |
| Sign-in | Supabase Auth, Google only (password sign-in for test accounts in development only) |
| Files | Cloudflare R2: private bucket for payment screenshots, public bucket for images |
| UI and validation | Tailwind, shadcn/ui (Base UI, `base-nova` style, Lucide icons), Zod 4 |
| Tests | Vitest with PGlite (in-memory Postgres, no Docker) |

Not used: tRPC, a client state library, a separate API, realtime, a monorepo.

## Structure

```
src/
  app/              routes only; pages call features
  features/
    account/  shops/  products/  cart/  orders/  payments/
      queries.ts    reads
      actions/      one file per action
      components/   UI for this feature
  db/
    schema/         Drizzle tables
    index.ts        database client
  server/           sign-in and access checks, R2
  components/ui/    shared UI; add shadcn components with `npx shadcn add <name>`
  lib/utils.ts      `cn()` for joining class names
drizzle/            generated migrations
```

Create a folder or file only when it has something in it.

## Rules

1. **The browser never queries the database.** Reads happen in server components through `queries.ts`. Writes go through server actions.
2. **Check access first.** Every shop query and action starts with the shared check, e.g. `requireShopRole(shopId, "staff")`. Drizzle's database role bypasses row-level security, so this check is what keeps shops apart.
3. **Row-level security stays on with no policies**, on every table. This blocks Supabase's public API from reading or writing them.
4. **Only `orders` changes order status or stock.** Checkout, cash orders, rejection and cancellation all call it. Other features never update those columns.
5. **Multi-step writes use one Drizzle transaction.** Don't write Postgres functions for workflows.
6. **Postgres enforces what must never break:** unique references, stock not below zero, required fields. Don't rely on app code alone.
7. **Validate every action's input with Zod.** Never accept prices, totals, statuses or the acting user from the browser.

## Migrations

- Change the Drizzle schema, generate the migration, read the SQL, then commit both.
- Update `docs/schema.dbml` in the same PR. Merging to `main` updates the diagram. Don't edit the schema on dbdiagram.io; the next sync overwrites it. Moving tables around there is fine.
- If someone else's migration merges first: pull `develop`, delete your unmerged migration, and generate it again.
- Supabase's pooled connection needs `prepare: false`.

## Tests

Required for access rules, money and stock. Each feature also needs a test that another shop's staff are refused. PGlite uses a single connection, so test "two buyers, last item" against the dev database.

## Scheduled jobs

Not needed while the project is in active development. Set up both before launch:

| Job | How |
|---|---|
| Keep the database awake | A daily cron route that runs one real query. Supabase pauses free projects after about a week of low activity. |
| Back up the database | A daily scheduled dump to a **private** R2 bucket. Never save dumps as GitHub Actions artifacts; this repo is public. Alert when a backup fails, and test restoring one before launch. |

GitHub turns off scheduled workflows in public repos after 60 days without repo activity, so don't rely on them after development slows down.

## Decisions

| Date | Decision |
|---|---|
| 2026-12-20 | Feature-driven structure. Full domain-driven design is too heavy for this scope. |
| 2026-12-20 | Drizzle for all queries, writes and migrations. Workflows are TypeScript transactions, not Postgres functions. |
| 2026-12-20 | Access is checked on the server; row-level security only blocks the public API. |
| 2026-12-20 | Stay on Vercel's free plan while building and accept its limits. Revisit hosting and plan terms before real shops use it. |
| 2026-12-20 | Stay on Supabase's free plan while building. Cron jobs cover pausing and backups before launch. |
| 2026-12-20 | One person builds the full schema first. Feature work starts after that. |
