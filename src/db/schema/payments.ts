import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { shops } from "./people";

export const paymentProviders = pgTable("payment_providers", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  // Lowercase, no spaces or punctuation.
  normalizedName: text("normalized_name").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
}).enableRLS();

export const paymentAccounts = pgTable("payment_accounts", {
  id: uuid().primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id),
  providerId: uuid("provider_id").notNull().references(() => paymentProviders.id),
  accountName: text("account_name").notNull(),
  accountNumber: text("account_number").notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.shopId)]).enableRLS();
