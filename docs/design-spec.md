# Design Specification & UI/UX Guide

**Status:** Agreed V1 (Option C — *Warm Sunlit Campus*). Scope, roles and business rules live in [`function-list.md`](function-list.md); code structure lives in [`architecture.md`](architecture.md). This page defines how Ebisu looks and behaves across all screens.

## 1. Principles

1. **Mobile-first for campus booths.** Students browse on phones and show pickup passes in bright outdoor light; staff verify payments and release merch at busy tables. Design every screen at `360px–390px` first, then expand for desktop tables.
2. **Signed-in everywhere.** There are no public landing or guest catalog screens (`EB-001`). Signed-out visitors see only the clean sign-in gate.
3. **Money, stock, and status must be unmistakable.** Never hide totals, payment destination details, rejection reasons, or refund blocks behind hover states or subtle color alone—always pair semantic color with explicit text labels.
4. **Merch photos are the hero.** Keep chrome warm, quiet, and border-defined (no decorative gradients, glowing borders, or analytics clutter).
5. **Broken media never blocks a sale.** Missing R2 images show a reserved placeholder box and never break checkout (`EB-007`), verification (`EB-012`), or hand-out (`EB-016`).

## 2. Design Tokens (`src/app/globals.css`)

All tokens live in `src/app/globals.css` as OKLCH CSS variables mapped into Tailwind v4 `@theme inline`. Dark mode follows the device setting automatically (`@media (prefers-color-scheme: dark)`).

### Colors

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` / `foreground` | Warm alabaster / warm ink | Warm charcoal / warm off-white | Page canvas and primary copy |
| `card` / `border` | Pure white / warm stone border | Elevated dark stone / 12% light border | Cards, panels, tables, dividers |
| `primary` / `primary-foreground` | Deep coastal pine / crisp light | Sunlit coastal teal / deep teal ink | Main CTAs, active tabs, focus rings |
| `secondary` / `muted` | Warm linen fills | Dark stone fills | Secondary actions, metadata wells, placeholders |
| `brand-accent` / `accent` | Warm terracotta + soft blush surface | Sunlit terracotta + warm dark tint | Highlights, Refund due callouts, hover accents |
| `success` | Deep emerald | Mint emerald | `Paid`, `Picked up`, verified states |
| `warning` | Deep ochre amber | Warm sunlit amber | `Pending payment`, low stock, approaching deadline |
| `info` | Coastal slate blue | Coastal sky | `Pre-order`, `Proceeding`, `Ready for pickup` |
| `destructive` | Warm crimson | Soft coral crimson | `Rejected`, sold out, cancel/remove actions, errors |

**Status badge mapping (`Badge` variants in `src/components/ui/badge.tsx`):**

- Order: `Pending payment` → `warning` · `Paid` → `success` · `Rejected` → `destructive` · `Cancelled` → `secondary`
- Order line: `Picked up` → `success` · `Refund due` → `accent` · `Refunded` → `secondary`
- Pre-order: `Open` / `Proceeding` / `Ready for pickup` → `info` · `Cancelled` → `destructive`

### Typography (`src/app/layout.tsx`)

- **UI & headings:** `DM Sans` (`font-sans`, `font-heading`) — friendly, legible on mobile screens.
- **Codes, references & numbers:** `JetBrains Mono` (`font-mono`) with `tabular-nums` for pickup codes, transfer reference numbers, account numbers, and `₱` prices/totals so `0/O` and `1/I/l` are unmistakable.
- **Scale:** Page title `text-2xl font-semibold tracking-tight` (one `<h1>` per page) · Section heading `text-base font-semibold` · Body `text-sm`–`text-base` (`leading-relaxed`) · Metadata/labels `text-xs text-muted-foreground`. Never drop body or badge text below `12px` (`text-xs`).

### Spacing, Containers & Radius

- **Grid:** Tailwind's `4px` base (`0.25rem`). Use `px-page-x` (`16px` mobile, `sm:px-6` desktop), `gap-section` / `space-y-section` (`24px` between page sections), and `p-card` (`16px` mobile, `sm:p-5` desktop).
- **Containers:** `max-w-narrow` (`28rem` — sign-in gate, pickup pass, single-column forms) · `max-w-content` (`64rem` — catalog, product detail, checkout, buyer orders) · `max-w-wide` (`80rem` — staff payment history and order tables).
- **Radius (`--radius: 0.75rem` / `12px`):** `rounded-sm` (`6px`) small chips · `rounded-md` (`9px`) buttons, inputs, inner wells · `rounded-lg` (`12px`) cards · `rounded-xl` (`16px`) dialogs/sheets · `rounded-full` status pills and shop avatars.

## 3. Components (`shadcn/ui`)

- Configured in `components.json` (`base-nova`, Base UI, `stone`, Lucide icons). Add primitives only when a feature needs them via `npx shadcn add <name>`.
- Use `Button` (`src/components/ui/button.tsx`) and `Badge` (`src/components/ui/badge.tsx`) as the shared baseline.
- Keep primary tap targets at least `40px–44px` tall on mobile booth flows (`Verify`, `Reject`, `Hand out`, `Add to cart`, `Place order`).

## 4. Imagery Rules

- **Aspect ratios:** Shop logo `1:1` (`rounded-full`, initial fallback) · Shop banner `3:1` or `16:9` crop (`EB-019`) · Product photos `4:3` or `16:9` crop (`EB-010`).
- **Delivery & fallback:** Public Cloudflare R2 URLs in a reserved aspect-ratio box (`aspect-4/3`, `aspect-square`, `aspect-3/1`) to prevent layout shift, with an `onError` fallback showing a neutral muted placeholder.
- **Private screenshots (`EB-007`, `EB-012`):** Loaded only via short-lived presigned R2 URLs; provide tap-to-enlarge when verifying transfers on mobile.

## 5. V1 Page Patterns

| Area | Functions | Layout & UX Pattern |
|---|---|---|
| **Sign-in Gate** | `EB-001` | Centered `max-w-narrow` card on warm canvas. Single primary Google sign-in CTA; dev-only password form separated by a quiet divider below. |
| **App Shell** | All signed-in | Sticky top bar (`h-14`) with Ebisu mark, Buyer nav (`Catalog`, `My Orders`, pending invite badge if any), and Shop/Admin switcher only for members/admins. Clean mobile drawer or compact bottom/top links. |
| **Catalog & Shop** | `EB-004`, `EB-019` | `max-w-content`. Search input + horizontal shop filter chips above a responsive product grid (`1` col mobile, `2` `sm:`, `3` `lg:`). Card shows 4:3 image, 1:1 shop logo + name, title, `font-mono tabular-nums` ₱ price, and stock or pre-order deadline badge (never MOQ). |
| **Product Detail** | `EB-005` | Split layout on desktop (`lg:grid-cols-2`), stacked on mobile: photo gallery first, then variant selector pills (sold-out variants disabled with label), custom fields (`EB-005`), quantity stepper, and sticky/clear Add to Cart CTA. |
| **Cart & Checkout** | `EB-006`, `EB-007` | Grouped strictly **one cart per shop**. Checkout shows itemized server-verified summary, radio cards for active shop payment accounts (copyable mono account number), transfer reference input (`font-mono uppercase`), and JPG/PNG/WebP screenshot upload. Inline error on duplicate reference tells the buyer only that the reference was already used. |
| **My Orders & Pickup Pass** | `EB-008`, `EB-009` | Filterable order list with status badges and rejection reason banner when rejected. Paid orders open a **Pickup Pass** (`max-w-narrow`, high-contrast card with dashed mono pickup code well, shop + buyer name, itemized lines + custom fields) designed to stay crisp as a phone screenshot. |
| **Staff Booth & Verification** | `EB-011`–`EB-016` | Task-focused queues with large touch targets: **Verify queue** shows screenshot preview + mono ref/amount + `Verify Paid` / `Reject (reason required)`. **Hand-out** starts with a prominent mono pickup-code lookup input and per-line release toggles (already-released lines show staff + timestamp; `Refund due`/`Refunded` lines are locked). **Cash order** uses a quick product/variant picker + buyer email lookup. **Pre-order progress** shows staff-only paid vs MOQ count, per-variant breakdown, and manual `Proceed` / `Cancel` / `Ready for pickup` actions. |
| **History, Exports & Admin** | `EB-017`–`EB-023` | `max-w-wide`. Filter bar + CSV export button above horizontally scrollable `tabular-nums` tables on desktop (stacked summary rows on `< sm`). Destructive actions (remove member, deactivate shop, retire provider) require explicit confirmation and block removing the last Owner. |
