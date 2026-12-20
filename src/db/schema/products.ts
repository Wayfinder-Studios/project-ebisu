import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { shops } from "./people";

export const productStatus = pgEnum("product_status", ["draft", "live", "closed", "archived"]);
export const preorderStatus = pgEnum("preorder_status", ["open", "proceeding", "ready", "cancelled"]);

export type CustomField = { id: string; label: string; required: boolean };

export const products = pgTable("products", {
  id: uuid().primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id),
  name: text().notNull(),
  description: text(),
  // R2 keys in display order; the first is the cover.
  imageKeys: jsonb("image_keys").$type<string[]>().notNull().default([]),
  status: productStatus().notNull().default("draft"),
  // Set = pre-order. Checkout refuses orders after it.
  deadlineAt: timestamp("deadline_at", { withTimezone: true }),
  preorderStatus: preorderStatus("preorder_status"),
  // Staff-only, for the whole product.
  moq: integer(),
  customFields: jsonb("custom_fields").$type<CustomField[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index().on(t.shopId, t.status),
  check("products_preorder_has_deadline", sql`(${t.deadlineAt} is null) = (${t.preorderStatus} is null)`),
  check("products_moq_positive", sql`${t.moq} > 0`),
]).enableRLS();

// Every product has at least one variant. One without options has no size or color.
export const productVariants = pgTable("product_variants", {
  id: uuid().primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id),
  size: text(),
  color: text(),
  priceCentavos: integer("price_centavos").notNull(),
  // Empty = unlimited.
  stock: integer(),
  isActive: boolean("is_active").notNull().default(true),
}, (t) => [
  unique("product_variants_options_unique").on(t.productId, t.size, t.color).nullsNotDistinct(),
  check("product_variants_price_not_negative", sql`${t.priceCentavos} >= 0`),
  check("product_variants_stock_not_negative", sql`${t.stock} >= 0`),
]).enableRLS();
