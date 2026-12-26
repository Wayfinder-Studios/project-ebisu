import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { orderItems, orders, paymentAccounts, paymentProviders, products, productVariants, shops } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { createOrder, createPickupCode, returnStock, takeStock } from "./order-rules";

let t: Awaited<ReturnType<typeof createTestDb>>;
let shopId: string, productId: string;
beforeAll(async () => { t = await createTestDb(); });
beforeEach(async () => {
  shopId = await t.addShop();
  const [product] = await t.db.insert(products).values({ shopId, name: "Shirt", status: "live" }).returning();
  productId = product.id;
});

async function addVariant(size: string, stock: number | null) {
  const [variant] = await t.db.insert(productVariants).values({ productId, size, priceCentavos: 25000, stock }).returning();
  return variant.id;
}

async function stockOf(variantId: string) {
  const [variant] = await t.db.select().from(productVariants).where(eq(productVariants.id, variantId));
  return variant.stock;
}

it("makes different, easy-to-read pickup codes", () => {
  const codes = Array.from({ length: 1000 }, createPickupCode);
  for (const code of codes) expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
  expect(new Set(codes).size).toBe(1000);
});

describe("takeStock", () => {
  it("reduces stock down to zero, then refuses", async () => {
    const variantId = await addVariant("M", 2);
    await takeStock(t.db, [{ variantId, quantity: 2 }]);
    expect(await stockOf(variantId)).toBe(0);
    await expect(takeStock(t.db, [{ variantId, quantity: 1 }])).rejects.toMatchObject({ code: "out_of_stock" });
  });

  it("keeps unlimited stock unlimited", async () => {
    const variantId = await addVariant("M", null);
    await takeStock(t.db, [{ variantId, quantity: 50 }]);
    expect(await stockOf(variantId)).toBeNull();
  });

  it("counts two lines of the same variant together", async () => {
    const variantId = await addVariant("M", 3);
    const line = { variantId, quantity: 2 };
    await expect(t.db.transaction((tx) => takeStock(tx, [line, line]))).rejects.toMatchObject({ code: "out_of_stock" });
    expect(await stockOf(variantId)).toBe(3);
  });

  it("takes nothing when any line is sold out", async () => {
    const variants = [await addVariant("S", 5), await addVariant("M", 0), await addVariant("L", 5)];
    const lines = variants.map((variantId) => ({ variantId, quantity: 1 }));
    await expect(t.db.transaction((tx) => takeStock(tx, lines))).rejects.toMatchObject({ code: "out_of_stock" });
    expect(await Promise.all(variants.map(stockOf))).toEqual([5, 0, 5]);
  });
});

describe("returnStock", () => {
  it("puts back every line of that order only, and leaves unlimited stock alone", async () => {
    const [limited, unlimited] = [await addVariant("M", 0), await addVariant("L", null)];
    const buyerId = await t.addUser();
    const addOrder = async (lines: [string, number][]) => {
      const id = crypto.randomUUID();
      await t.db.insert(orders).values({ id, shopId, buyerId, pickupCode: id, status: "paid", method: "cash", totalCentavos: 0 });
      await t.db.insert(orderItems).values(lines.map(([variantId, quantity]) => (
        { orderId: id, variantId, productId, productName: "Shirt", variantLabel: "M", unitPriceCentavos: 0, quantity })));
      return id;
    };
    const orderId = await addOrder([[limited, 2], [limited, 1], [unlimited, 4]]);
    await addOrder([[limited, 10]]);

    await returnStock(t.db, orderId);
    expect(await stockOf(limited)).toBe(3);
    expect(await stockOf(unlimited)).toBeNull();
  });
});

describe("createOrder", () => {
  let buyerId: string, staffId: string, variantId: string;
  beforeEach(async () => {
    [buyerId, staffId, variantId] = [await t.addUser(), await t.addUser(), await addVariant("M", 5)];
  });

  type Input = Parameters<typeof createOrder>[1];
  const order = (extra: Partial<Input> = {}): Input => ({
    id: crypto.randomUUID(), shopId, buyerId, lines: [{ variantId, quantity: 2 }],
    payment: { method: "cash", takenBy: staffId }, ...extra,
  });
  const refused = (input: Input, code: string) =>
    expect(createOrder(t.db, input)).rejects.toMatchObject({ code });
  const savedOrders = () => t.db.select().from(orders).where(eq(orders.shopId, shopId));

  async function addAccount(ownerShop = shopId, providerId?: string) {
    if (!providerId) {
      const name = crypto.randomUUID();
      [{ id: providerId }] = await t.db.insert(paymentProviders).values({ name, normalizedName: name }).returning();
    }
    const [account] = await t.db.insert(paymentAccounts)
      .values({ shopId: ownerShop, providerId, accountName: "Org", accountNumber: "0900" }).returning();
    return account;
  }
  const transfer = (accountId: string, reference = "abc-123"): Input["payment"] =>
    ({ method: "transfer", accountId, reference, screenshotKey: "key" });

  it("saves a paid cash order with prices from the database", async () => {
    const large = await addVariant("L", null);
    await t.db.update(productVariants).set({ priceCentavos: 30000, color: "Red" }).where(eq(productVariants.id, large));
    const input = order({ lines: [{ variantId, quantity: 2 }, { variantId: large, quantity: 1 }] });
    await createOrder(t.db, input);

    const [saved] = await savedOrders();
    expect(saved).toMatchObject({ id: input.id, buyerId, status: "paid", totalCentavos: 80000, decidedBy: staffId });
    expect(saved.decidedAt).not.toBeNull();
    const items = await t.db.select().from(orderItems).where(eq(orderItems.orderId, input.id));
    expect(items).toHaveLength(2);
    expect(items).toEqual(expect.arrayContaining([
      expect.objectContaining({ variantId, productName: "Shirt", variantLabel: "M", unitPriceCentavos: 25000, quantity: 2 }),
      expect.objectContaining({ variantId: large, variantLabel: "L / Red", unitPriceCentavos: 30000, quantity: 1 }),
    ]));
    expect(await stockOf(variantId)).toBe(3);
  });

  it("saves a pending transfer with a copy of the account", async () => {
    const account = await addAccount();
    await createOrder(t.db, order({ payment: transfer(account.id, " ab c-1–2 ") }));
    expect(await savedOrders()).toMatchObject([{
      status: "pending", providerId: account.providerId, paidToName: "Org", paidToNumber: "0900",
      referenceNormalized: "ABC12", decidedBy: null,
    }]);
  });

  it("saves nothing when a line is sold out", async () => {
    const soldOut = await addVariant("L", 0);
    await refused(order({ lines: [{ variantId, quantity: 1 }, { variantId: soldOut, quantity: 1 }] }), "out_of_stock");
    expect(await savedOrders()).toEqual([]);
    expect(await stockOf(variantId)).toBe(5);
  });

  it("creates an order sent twice only once, even if it took the last item", async () => {
    const account = await addAccount();
    const input = order({ lines: [{ variantId, quantity: 5 }], payment: transfer(account.id) });
    await createOrder(t.db, input);
    await createOrder(t.db, input);
    expect(await savedOrders()).toHaveLength(1);
    expect(await stockOf(variantId)).toBe(0);
  });

  it("refuses a reference already used with the same provider in another shop", async () => {
    const other = await addAccount(await t.addShop());
    await t.db.insert(orders).values({
      id: crypto.randomUUID(), shopId: other.shopId, buyerId, pickupCode: crypto.randomUUID(), status: "pending", method: "transfer",
      totalCentavos: 0, paymentAccountId: other.id, providerId: other.providerId, paidToName: "Org", paidToNumber: "0900",
      reference: "ABC123", referenceNormalized: "ABC123", screenshotKey: "key",
    });
    const account = await addAccount(shopId, other.providerId);
    await refused(order({ payment: transfer(account.id, "abc 123") }), "reference_used");
    expect(await stockOf(variantId)).toBe(5);
  });

  it("refuses another shop's account, an archived account and a blank reference", async () => {
    const account = await addAccount();
    await refused(order({ payment: transfer(account.id, " - ") }), "invalid_reference");
    await refused(order({ payment: transfer((await addAccount(await t.addShop())).id) }), "invalid_account");
    await t.db.update(paymentAccounts).set({ archivedAt: new Date() }).where(eq(paymentAccounts.id, account.id));
    await refused(order({ payment: transfer(account.id) }), "invalid_account");
  });

  it("refuses another shop's products and empty orders", async () => {
    await refused(order({ shopId: await t.addShop() }), "unavailable");
    await refused(order({ lines: [] }), "empty_order");
  });

  it("refuses inactive shops and variants", async () => {
    await t.db.update(productVariants).set({ isActive: false }).where(eq(productVariants.id, variantId));
    await refused(order(), "unavailable");
    await t.db.update(productVariants).set({ isActive: true }).where(eq(productVariants.id, variantId));
    await t.db.update(shops).set({ isActive: false }).where(eq(shops.id, shopId));
    await refused(order(), "unavailable");
  });

  const [past, future] = [new Date(Date.now() - 60_000), new Date(Date.now() + 3_600_000)];
  it.each([
    ["a draft", { status: "draft" }],
    ["a closed product", { status: "closed" }],
    ["a pre-order past its deadline", { deadlineAt: past, preorderStatus: "open" }],
    ["a cancelled pre-order", { deadlineAt: future, preorderStatus: "cancelled" }],
  ] as const)("refuses %s", async (_, change) => {
    await t.db.update(products).set(change).where(eq(products.id, productId));
    await refused(order(), "unavailable");
  });

  it("accepts an open pre-order", async () => {
    await t.db.update(products).set({ deadlineAt: future, preorderStatus: "open" }).where(eq(products.id, productId));
    await createOrder(t.db, order());
    expect(await savedOrders()).toHaveLength(1);
  });

  it("requires required custom fields and ignores unknown ones", async () => {
    const customFields = [{ id: "name", label: "Jersey name", required: true }, { id: "note", label: "Note", required: false }];
    await t.db.update(products).set({ customFields }).where(eq(products.id, productId));
    await refused(order({ lines: [{ variantId, quantity: 1, customValues: { name: " " } }] }), "missing_field");

    const input = order({ lines: [{ variantId, quantity: 1, customValues: { name: " CRUZ ", other: "x" } }] });
    await createOrder(t.db, input);
    const [item] = await t.db.select().from(orderItems).where(eq(orderItems.orderId, input.id));
    expect(item.customValues).toEqual([{ label: "Jersey name", value: "CRUZ" }]);
  });
});
