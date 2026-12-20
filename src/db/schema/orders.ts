import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { paymentAccounts, paymentProviders } from "./payments";
import { profiles, shops } from "./people";
import { products, productVariants } from "./products";

export const orderStatus = pgEnum("order_status", ["pending", "paid", "rejected", "cancelled"]);
export const paymentMethod = pgEnum("payment_method", ["transfer", "cash"]);

export type CustomValue = { label: string; value: string };

// One order has exactly one payment, so payment details live here.
export const orders = pgTable("orders", {
  // Created by the checkout form, so a double tap can't create two orders.
  id: uuid().primaryKey(),
  shopId: uuid("shop_id").notNull().references(() => shops.id),
  buyerId: uuid("buyer_id").notNull().references(() => profiles.id),
  pickupCode: text("pickup_code").notNull().unique(),
  status: orderStatus().notNull(),
  method: paymentMethod().notNull(),
  totalCentavos: integer("total_centavos").notNull(),

  paymentAccountId: uuid("payment_account_id").references(() => paymentAccounts.id),
  // Copied from the account, so editing it later keeps history correct.
  providerId: uuid("provider_id").references(() => paymentProviders.id),
  paidToName: text("paid_to_name"),
  paidToNumber: text("paid_to_number"),
  reference: text(),
  // Uppercase, no spaces or dashes.
  referenceNormalized: text("reference_normalized"),
  screenshotKey: text("screenshot_key"),

  // Who verified, rejected, cancelled or took the cash.
  decidedBy: uuid("decided_by").references(() => profiles.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  rejectReason: text("reject_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Rejected and cancelled orders free the reference, so the buyer can resubmit.
  uniqueIndex("orders_reference_unique").on(t.providerId, t.referenceNormalized)
    .where(sql`${t.status} in ('pending', 'paid')`),
  index().on(t.shopId, t.createdAt),
  index().on(t.buyerId, t.createdAt),
  check("orders_total_not_negative", sql`${t.totalCentavos} >= 0`),
  check("orders_rejected_has_reason", sql`${t.status} <> 'rejected' or ${t.rejectReason} is not null`),
  check("orders_payment_details", sql`num_nulls(${t.paymentAccountId}, ${t.providerId}, ${t.paidToName}, ${t.paidToNumber}, ${t.reference}, ${t.referenceNormalized}, ${t.screenshotKey}) = case when ${t.method} = 'transfer' then 0 else 7 end`),
]).enableRLS();

export const orderItems = pgTable("order_items", {
  id: uuid().primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id),
  productId: uuid("product_id").notNull().references(() => products.id),
  // Copied at order time.
  productName: text("product_name").notNull(),
  variantLabel: text("variant_label").notNull(),
  unitPriceCentavos: integer("unit_price_centavos").notNull(),
  quantity: integer().notNull(),
  // Different names = separate lines.
  customValues: jsonb("custom_values").$type<CustomValue[]>().notNull().default([]),

  pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
  pickedUpBy: uuid("picked_up_by").references(() => profiles.id),

  // Blocks hand-out once set.
  refundDueAt: timestamp("refund_due_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  refundedBy: uuid("refunded_by").references(() => profiles.id),
  refundNote: text("refund_note"),
}, (t) => [
  index().on(t.orderId),
  index().on(t.productId),
  index().on(t.variantId),
  check("order_items_quantity_positive", sql`${t.quantity} > 0`),
]).enableRLS();
