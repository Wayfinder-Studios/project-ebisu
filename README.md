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
└── design-spec.md          # UI notes (draft)
```

Schema diagram: [dbdiagram.io](https://dbdiagram.io/d/6b277d90458fa74b31121c36), updated from `schema.dbml` on merge to `main`. Once coding starts, `src/db/schema/` is the source.

---

## Tech Stack

Details and code rules are in [docs/architecture.md](docs/architecture.md).

- **Frontend / Framework:** Next.js (App Router), TypeScript, TailwindCSS
- **Hosting:** Vercel (Free Tier)
- **Database:** Supabase (PostgreSQL), accessed through Drizzle
- **Auth:** Supabase Auth with Google OAuth only (every account starts as a Buyer)
- **Storage:** Cloudflare R2 (private bucket for payment screenshots via presigned URLs, public bucket for product and shop images)

---

## How We Work

- Tasks, owners, status and bugs live in the team's Google Sheet, not in this repo.
- Branch from `main`, keep PRs small, and put the function ID in the title (e.g. `EB-007 checkout`).
- Merge your own PR once it works. Get one teammate's review for migrations, access rules, or code that changes money or stock.
- Rules for coding agents are in [AGENTS.md](AGENTS.md).

---

## License

Proprietary and confidential. See [LICENSE](LICENSE) for terms.
