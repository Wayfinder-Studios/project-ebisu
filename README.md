# Project Ebisu

> **Campus Merch Platform** for student organizations at Visayas State University.

---

## Overview

Ebisu lets student orgs sell merch without spreadsheets and chat threads:
- **Inventory:** products with variants (size/color), stock or pre-order with deadline, plus staff-only MOQ tracking.
- **Payment history:** every GCash/Maya/bank transfer and cash sale in one place, filterable and exportable.
- **Buying:** buyers sign in with Google, browse all shops, check out with a transfer screenshot (or pay cash to staff), and pick up with a code at the booth.

Every user must be signed in; there is no guest access.

---

## Documentation

```
AGENTS.md                  # Rules for coding agents (CLAUDE.md points here)
docs/
├── function-list.md        # V1 scope: roles, functions (EB-xxx), business rules
├── architecture.md         # Stack, folder structure, code rules
├── schema.dbml             # Database schema (agreed V1)
└── design-spec.md          # Design tokens and UI/UX guide
```

Schema diagram: [dbdiagram.io](https://dbdiagram.io/d/6b277d90458fa74b31121c36), updated from `schema.dbml` on merge to `main`. The source is `src/db/schema/`; a test fails if the two differ.

---

## Tech Stack

Details and code rules are in [docs/architecture.md](docs/architecture.md).

- **Frontend / Framework:** Next.js (App Router), TypeScript, TailwindCSS
- **Hosting:** Vercel (Free Tier)
- **Database:** Supabase (PostgreSQL), accessed through Drizzle
- **Auth:** Supabase Auth with Google OAuth only (every account starts as a Buyer)
- **Storage:** Cloudflare R2 (private bucket for payment screenshots via presigned URLs, public bucket for product and shop images)

---

## Running It

Needs Node 22.14 or newer.

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in. Ask a teammate for the dev values; never commit them.
3. `npm run dev`, then open http://localhost:3000

**Test accounts.** With `DEV_PASSWORD_SIGNIN=true` in `.env.local`, the sign-in page also shows a password form. The team's test accounts (two admins, two buyers, and an owner and a staff member in each of two test shops) already exist in the dev project; the list and password are in the team's Google Sheet, never in this repo. To add one, create it in the dev Supabase project under Authentication > Users > Add user (tick Auto Confirm User). Email sign-in is on in the dev project only; never turn it on in production, and never set this flag on Vercel.

**Sample data.** Add the eight `SEED_*_EMAIL` entries from the Test accounts sheet to `.env.local` and run `npm run db:seed` to populate shared payment providers, payment accounts, products/variants, and orders in every status for the two test shops. The script is idempotent, never wipes existing rows, and refuses to run in production.

**Image storage.** Set the R2 variables shown in `.env.example` using the dev account. `R2_PUBLIC_URL` is the base URL of the public image bucket; the payment screenshot bucket must remain private. Configure R2 CORS for the app's origin to allow browser `PUT` requests with the `Content-Type` header. Upload inputs must use `accept="image/jpeg,image/png,image/webp"`, not `image/*` or `image/heic`; test the first upload screen on a real iPhone. Request an upload URL using the selected file's type and size, then `PUT` that same file with its exact content type and size. The shared upload action returns a short-lived URL and an object key. The signed URL binds the content type and length, and `verifyUploadedImage` must still run on the server before saving the key to check stored type, signature and the 15 MiB limit. Unused uploads should be removed by a storage cleanup policy.

**Live R2 smoke test.** Run `RUN_R2_SMOKE=1 npm test -- src/server/image-storage.live.test.ts` after configuring the dev R2 buckets and CORS for `http://localhost:3000`. Set `R2_TEST_ORIGIN` if the app uses another origin. The test uploads one temporary PNG to each bucket, checks CORS preflight, verifies and reads both objects, confirms that wrong content types and lengths are rejected, then deletes only its own keys. It is skipped in ordinary test runs. This checks CORS response headers, not a real browser's enforcement; a browser upload still needs a manual check when its UI exists.

For local development, add this CORS policy to **both** dev buckets in Cloudflare R2 (replace the origin if needed):

```json
[{ "AllowedOrigins": ["http://localhost:3000"], "AllowedMethods": ["GET", "PUT"], "AllowedHeaders": ["Content-Type"] }]
```

| Command | What it does |
|---|---|
| `npm test` | Runs the tests. No database needed. |
| `npm run lint`, `npm run typecheck` | Checks the code |
| `npm run db:generate` | Creates a migration after a schema change |
| `npm run db:migrate` | Applies migrations to the database in `.env.local` |
| `npm run db:seed` | Seeds sample dev data for the test shops and accounts |

Every PR runs all of these checks except `db:migrate`.

---

## How We Work

- Tasks, owners, status and bugs live in the team's Google Sheet, not in this repo.
- We use gitflow. Keep PRs small, and title them `type(task ID): brief description` (e.g. `feature(T-04): order rules`).

  | Branch | Starts from | Merges into |
  |---|---|---|
  | `feature/*`, `fix/*`, `refactor/*` | `develop` | `develop` |
  | `release/*` | `develop` | `main` and `develop` |
  | `hotfix/*` | `main` | `main` and `develop` |

- Every PR to `main` or `develop` needs approval from Jamir, Xyryll, Dohn or the project account (`projectebisumail-prog`). Pushing new commits clears it. Call out migrations, access rules, and code that changes money or stock.
- Rules for coding agents are in [AGENTS.md](AGENTS.md).

---

## License

Proprietary and confidential. See [LICENSE](LICENSE) for terms.
