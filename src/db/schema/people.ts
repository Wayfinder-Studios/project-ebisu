import { boolean, index, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

export const memberRole = pgEnum("member_role", ["owner", "staff"]);

export const profiles = pgTable("profiles", {
  id: uuid().primaryKey().references(() => authUsers.id),
  email: text().notNull().unique(),
  name: text().notNull(),
  mobile: text(),
  isAdmin: boolean("is_admin").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const shops = pgTable("shops", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  description: text(),
  logoKey: text("logo_key"),
  bannerKey: text("banner_key"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

// Declining, cancelling or removing deletes the row. Lock the shop row when
// removing or demoting an owner, so the last one always stays.
export const shopMembers = pgTable("shop_members", {
  shopId: uuid("shop_id").notNull().references(() => shops.id),
  userId: uuid("user_id").notNull().references(() => profiles.id),
  role: memberRole().notNull(),
  invitedBy: uuid("invited_by").notNull().references(() => profiles.id),
  invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
  // Empty = still invited, no access yet.
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
}, (t) => [
  primaryKey({ columns: [t.shopId, t.userId] }),
  index().on(t.userId),
]).enableRLS();
