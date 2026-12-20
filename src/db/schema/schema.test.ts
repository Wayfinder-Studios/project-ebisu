import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "../test-db";
import { orders, paymentAccounts, paymentProviders, products, productVariants } from ".";

let t: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => { t = await createTestDb(); });

/** The name of the database rule a query broke. */
async function broken(query: PromiseLike<unknown>) {
  try {
    await query;
  } catch (error) {
    const { constraint } = (error as { cause: { constraint?: string } }).cause;
    return constraint;
  }
  return "nothing";
}

describe("orders", () => {
  let buyerId: string, shopA: string, shopB: string, gcash: string, maya: string;

  beforeEach(async () => {
    [buyerId, shopA, shopB] = [await t.addUser(), await t.addShop(), await t.addShop()];
    [gcash, maya] = (await t.db.insert(paymentProviders)
      .values(["gcash", "maya"].map((n) => ({ name: n, normalizedName: n + crypto.randomUUID() })))
      .returning()).map((p) => p.id);
  });

  async function transfer(shopId: string, providerId: string, extra: Partial<typeof orders.$inferInsert> = {}) {
    const [account] = await t.db.insert(paymentAccounts)
      .values({ shopId, providerId, accountName: "Org", accountNumber: "0900" }).returning();
    return {
      id: crypto.randomUUID(), shopId, buyerId, pickupCode: crypto.randomUUID(), status: "pending", method: "transfer",
      totalCentavos: 25000, paymentAccountId: account.id, providerId, paidToName: "Org", paidToNumber: "0900",
      reference: "abc-123", referenceNormalized: "ABC123", screenshotKey: "key", ...extra,
    } satisfies typeof orders.$inferInsert;
  }

  it("refuses the same order sent twice", async () => {
    const order = await transfer(shopA, gcash);
    await t.db.insert(orders).values(order);
    const again = { ...order, pickupCode: "other", referenceNormalized: "OTHER" };
    expect(await broken(t.db.insert(orders).values(again))).toBe("orders_pkey");
  });

  it("refuses a used reference in any shop, but only for the same provider", async () => {
    await t.db.insert(orders).values(await transfer(shopA, gcash));
    expect(await broken(t.db.insert(orders).values(await transfer(shopB, gcash)))).toBe("orders_reference_unique");
    expect(await broken(t.db.insert(orders).values(await transfer(shopB, maya)))).toBe("nothing");
  });

  it.each(["rejected", "cancelled"] as const)("frees the reference once the order is %s", async (status) => {
    const order = await transfer(shopA, gcash);
    await t.db.insert(orders).values(order);
    await t.db.update(orders).set({ status, rejectReason: "Wrong amount" }).where(eq(orders.id, order.id));
    expect(await broken(t.db.insert(orders).values(await transfer(shopA, gcash)))).toBe("nothing");
  });

  it("refuses a rejection without a reason", async () => {
    const order = await transfer(shopA, gcash, { status: "rejected" });
    expect(await broken(t.db.insert(orders).values(order))).toBe("orders_rejected_has_reason");
  });

  it("needs full details for transfers and none for cash", async () => {
    const order = await transfer(shopA, gcash);
    expect(await broken(t.db.insert(orders).values({ ...order, screenshotKey: null }))).toBe("orders_payment_details");
    expect(await broken(t.db.insert(orders).values({ ...order, method: "cash" }))).toBe("orders_payment_details");
    const cash = { id: crypto.randomUUID(), shopId: shopA, buyerId, pickupCode: crypto.randomUUID(), status: "paid", method: "cash", totalCentavos: 100 } as const;
    expect(await broken(t.db.insert(orders).values(cash))).toBe("nothing");
  });
});

describe("products", () => {
  let productId: string;
  beforeEach(async () => {
    const [product] = await t.db.insert(products).values({ shopId: await t.addShop(), name: "Shirt" }).returning();
    productId = product.id;
  });

  it("never lets stock go below zero", async () => {
    const [variant] = await t.db.insert(productVariants).values({ productId, priceCentavos: 25000, stock: 1 }).returning();
    const takeOne = () => t.db.update(productVariants).set({ stock: sql`${productVariants.stock} - 1` }).where(eq(productVariants.id, variant.id));
    expect(await broken(takeOne())).toBe("nothing");
    expect(await broken(takeOne())).toBe("product_variants_stock_not_negative");
  });

  it("refuses two variants with the same options, even when empty", async () => {
    await t.db.insert(productVariants).values({ productId, priceCentavos: 1 });
    expect(await broken(t.db.insert(productVariants).values({ productId, priceCentavos: 1 }))).toBe("product_variants_options_unique");
  });

  it("only allows a pre-order status together with a deadline", async () => {
    const set = (values: Partial<typeof products.$inferInsert>) => t.db.update(products).set(values).where(eq(products.id, productId));
    expect(await broken(set({ preorderStatus: "open" }))).toBe("products_preorder_has_deadline");
    expect(await broken(set({ deadlineAt: new Date() }))).toBe("products_preorder_has_deadline");
    expect(await broken(set({ preorderStatus: "open", deadlineAt: new Date() }))).toBe("nothing");
  });
});

describe("database", () => {
  it("locks every table against Supabase's public API", async () => {
    const { rows: open } = await t.db.execute(sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity`);
    const { rows: policies } = await t.db.execute(sql`select policyname from pg_policies where schemaname = 'public'`);
    expect({ open, policies }).toEqual({ open: [], policies: [] });
  });

  it("matches the diagram in docs/schema.dbml", async () => {
    const dbml = readFileSync("docs/schema.dbml", "utf8");
    const diagram = [...dbml.matchAll(/^Table (\w+) \{\r?\n([\s\S]*?)^\}/gm)].flatMap(([, table, body]) =>
      [...body.matchAll(/^ {2}(\w+) (\w+)( \[.*)?\r?$/gm)].map(([, column, type, options = ""]) =>
        `${table}.${column} ${type}${/\b(not null|pk)\b/.test(options.replace(/note: '.*'/, "")) ? " not null" : ""}`));
    const { rows } = await t.db.execute<{ line: string }>(sql`
      select table_name || '.' || column_name || ' ' || case udt_name when 'int4' then 'integer' when 'bool' then 'boolean' else udt_name end
        || case is_nullable when 'NO' then ' not null' else '' end as line
      from information_schema.columns where table_schema = 'public'`);
    expect(diagram.sort()).toEqual(rows.map((r) => r.line).sort());
  });
});
