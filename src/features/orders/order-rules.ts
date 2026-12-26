import { randomInt } from "node:crypto";
import { and, eq, gt, gte, inArray, isNull, ne, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { orderItems, orders, paymentAccounts, products, productVariants, shops } from "@/db/schema";

type OrderErrorCode = "empty_order" | "unavailable" | "missing_field" | "invalid_account" | "invalid_reference" | "reference_used" | "out_of_stock";

export class OrderError extends Error {
  constructor(readonly code: OrderErrorCode) {
    super(code);
  }
}

// No 0/O or 1/I/L, which are easy to misread.
const CODE_CHARACTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function createPickupCode() {
  return Array.from({ length: 8 }, () => CODE_CHARACTERS[randomInt(CODE_CHARACTERS.length)]).join("");
}

/** Call inside a transaction, so a sold-out line undoes the others. */
export async function takeStock(tx: Db, lines: { variantId: string; quantity: number }[]) {
  // Fixed order prevents deadlocks.
  const sorted = lines.toSorted((a, b) => (a.variantId < b.variantId ? -1 : 1));
  for (const { variantId, quantity } of sorted) {
    const [taken] = await tx.update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${quantity}` })
      .where(and(eq(productVariants.id, variantId), or(isNull(productVariants.stock), gte(productVariants.stock, quantity))))
      .returning({ id: productVariants.id });
    if (!taken) throw new OrderError("out_of_stock");
  }
}

/** Call once per order, in the transaction that moves it out of pending. */
export async function returnStock(tx: Db, orderId: string) {
  const lines = await tx.select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
    .from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(orderItems.variantId);
  for (const { variantId, quantity } of lines) {
    await tx.update(productVariants)
      .set({ stock: sql`${productVariants.stock} + ${quantity}` })
      .where(eq(productVariants.id, variantId));
  }
}

type Payment =
  | { method: "cash"; takenBy: string }
  | { method: "transfer"; accountId: string; reference: string; screenshotKey: string };

type NewOrder = {
  id: string;
  shopId: string;
  buyerId: string;
  /** `customValues` is keyed by custom field ID. */
  lines: { variantId: string; quantity: number; customValues?: Record<string, string> }[];
  payment: Payment;
};

/** Callers check access first. Sending the same order twice creates it once. */
export async function createOrder(db: Db, { id, shopId, buyerId, lines, payment }: NewOrder) {
  if (lines.length === 0) throw new OrderError("empty_order");

  await db.transaction(async (tx) => {
    const items = await buildItems(tx, shopId, lines);
    const [created] = await tx.insert(orders).values({
      id, shopId, buyerId,
      pickupCode: createPickupCode(),
      totalCentavos: items.reduce((sum, item) => sum + item.unitPriceCentavos * item.quantity, 0),
      ...(await paymentDetails(tx, shopId, payment)),
    }).onConflictDoNothing().returning({ id: orders.id });

    if (!created) {
      const [existing] = await tx.select({ id: orders.id }).from(orders)
        .where(and(eq(orders.id, id), eq(orders.shopId, shopId), eq(orders.buyerId, buyerId)));
      if (existing) return;
      throw new OrderError("reference_used");
    }

    await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: id })));
    await takeStock(tx, items);
  });
}

async function buildItems(tx: Db, shopId: string, lines: NewOrder["lines"]) {
  const rows = await tx.select({ variant: productVariants, product: products })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(shops, eq(shops.id, products.shopId))
    .where(and(
      inArray(productVariants.id, lines.map((line) => line.variantId)),
      eq(shops.id, shopId),
      eq(shops.isActive, true),
      eq(products.status, "live"),
      eq(productVariants.isActive, true),
      or(isNull(products.deadlineAt), and(gt(products.deadlineAt, new Date()), ne(products.preorderStatus, "cancelled"))),
    ))
    // A pre-order can't be cancelled while a paid order for it is being saved.
    .for("share", { of: products });
  const byVariant = new Map(rows.map((row) => [row.variant.id, row]));

  return lines.map(({ variantId, quantity, customValues = {} }) => {
    const row = byVariant.get(variantId);
    if (!row) throw new OrderError("unavailable");
    const { variant, product } = row;
    return {
      variantId,
      productId: product.id,
      productName: product.name,
      variantLabel: [variant.size, variant.color].filter(Boolean).join(" / "),
      unitPriceCentavos: variant.priceCentavos,
      quantity,
      customValues: product.customFields.flatMap((field) => {
        const value = customValues[field.id]?.trim();
        if (value) return [{ label: field.label, value }];
        if (field.required) throw new OrderError("missing_field");
        return [];
      }),
    };
  });
}

async function paymentDetails(tx: Db, shopId: string, payment: Payment) {
  if (payment.method === "cash") {
    return { method: "cash", status: "paid", decidedBy: payment.takenBy, decidedAt: new Date() } as const;
  }
  const [account] = await tx.select().from(paymentAccounts)
    .where(and(eq(paymentAccounts.id, payment.accountId), eq(paymentAccounts.shopId, shopId), isNull(paymentAccounts.archivedAt)));
  if (!account) throw new OrderError("invalid_account");
  const referenceNormalized = payment.reference.replace(/[\s\p{Dash}]/gu, "").toUpperCase();
  if (!referenceNormalized) throw new OrderError("invalid_reference");
  return {
    method: "transfer",
    status: "pending",
    paymentAccountId: account.id,
    providerId: account.providerId,
    paidToName: account.accountName,
    paidToNumber: account.accountNumber,
    reference: payment.reference,
    referenceNormalized,
    screenshotKey: payment.screenshotKey,
  } as const;
}
