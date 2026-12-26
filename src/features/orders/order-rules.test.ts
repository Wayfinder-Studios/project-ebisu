import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { orderItems, orders, products, productVariants } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { createPickupCode, returnStock, takeStock } from "./order-rules";

let t: Awaited<ReturnType<typeof createTestDb>>;
let shopId: string, productId: string;
beforeAll(async () => { t = await createTestDb(); });
beforeEach(async () => {
  shopId = await t.addShop();
  const [product] = await t.db.insert(products).values({ shopId, name: "Shirt" }).returning();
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
