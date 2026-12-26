import { and, eq, gte, isNull, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { orderItems, productVariants } from "@/db/schema";

export class OrderError extends Error {
  constructor(readonly code: "out_of_stock") {
    super(code);
  }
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
