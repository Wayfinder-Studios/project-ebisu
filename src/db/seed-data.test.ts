import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createOrder } from "@/features/orders/order-rules";
import { checkImageKey } from "@/server/image-rules";
import { hasShopRole } from "@/server/shop-access";
import {
  orderItems,
  orders,
  paymentAccounts,
  paymentProviders,
  products,
  productVariants,
  profiles,
  shopMembers,
  shops,
} from "./schema";
import { seedSampleData, type SeedAccounts } from "./seed-data";
import { createTestDb, type TestDb } from "./test-db";

const FIXED_NOW = new Date("2026-12-28T12:00:00.000Z");

const EXPECTED_COUNTS = {
  profiles: 8,
  shops: 2,
  shopMembers: 4,
  paymentProviders: 8,
  paymentAccounts: 7,
  products: 12,
  productVariants: 23,
  orders: 12,
  orderItems: 19,
};

async function addAuthUser(t: TestDb, email: string, name: string) {
  const id = crypto.randomUUID();
  await t.db.execute(sql`insert into auth.users values (${id})`);
  return { id, email, name };
}

async function createSeedAccounts(t: TestDb): Promise<SeedAccounts> {
  return {
    admin1: await addAuthUser(t, "admin1@test.local", "Admin One"),
    admin2: await addAuthUser(t, "admin2@test.local", "Admin Two"),
    buyer1: await addAuthUser(t, "buyer1@test.local", "Buyer One"),
    buyer2: await addAuthUser(t, "buyer2@test.local", "Buyer Two"),
    shopAOwner: await addAuthUser(t, "owner-a@test.local", "Owner A"),
    shopAStaff: await addAuthUser(t, "staff-a@test.local", "Staff A"),
    shopBOwner: await addAuthUser(t, "owner-b@test.local", "Owner B"),
    shopBStaff: await addAuthUser(t, "staff-b@test.local", "Staff B"),
  };
}

async function tableCounts(t: TestDb) {
  return {
    profiles: (await t.db.select().from(profiles)).length,
    shops: (await t.db.select().from(shops)).length,
    shopMembers: (await t.db.select().from(shopMembers)).length,
    paymentProviders: (await t.db.select().from(paymentProviders)).length,
    paymentAccounts: (await t.db.select().from(paymentAccounts)).length,
    products: (await t.db.select().from(products)).length,
    productVariants: (await t.db.select().from(productVariants)).length,
    orders: (await t.db.select().from(orders)).length,
    orderItems: (await t.db.select().from(orderItems)).length,
  };
}

describe("seedSampleData", () => {
  it("seeds providers, shops, roles, products, variants, and orders in every status", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);
    const { shopAId, shopBId } = await seedSampleData(t.db, accounts, FIXED_NOW);

    expect(await tableCounts(t)).toEqual(EXPECTED_COUNTS);

    const allProviders = await t.db.select().from(paymentProviders);
    expect(allProviders.some((p) => p.normalizedName === "gcash" && p.isActive)).toBe(true);
    expect(allProviders.some((p) => p.normalizedName === "maya" && p.isActive)).toBe(true);
    expect(allProviders.some((p) => !p.isActive)).toBe(true);

    const allAccounts = await t.db.select().from(paymentAccounts);
    const accountById = new Map(allAccounts.map((a) => [a.id, a]));
    const retiredProviderIds = new Set(allProviders.filter((p) => !p.isActive).map((p) => p.id));
    expect(allAccounts.some((a) => a.archivedAt !== null)).toBe(true);
    expect(allAccounts.some((a) => a.archivedAt === null && retiredProviderIds.has(a.providerId))).toBe(true);

    const allProducts = await t.db.select().from(products);
    const productById = new Map(allProducts.map((p) => [p.id, p]));
    expect(new Set(allProducts.map((p) => p.status))).toEqual(new Set(["draft", "live", "closed", "archived"]));
    expect(new Set(allProducts.map((p) => p.preorderStatus).filter(Boolean)))
      .toEqual(new Set(["open", "proceeding", "ready", "cancelled"]));
    expect(allProducts.some((p) => p.shopId === shopAId && p.status === "live")).toBe(true);
    expect(allProducts.some((p) => p.shopId === shopBId && p.status === "live")).toBe(true);

    const farFuture = new Date(FIXED_NOW.getTime() + 300 * 24 * 60 * 60 * 1000);
    for (const product of allProducts) {
      if (product.preorderStatus === "open") {
        expect(product.deadlineAt!.getTime()).toBeGreaterThan(farFuture.getTime());
      }
      if (product.preorderStatus && product.preorderStatus !== "open") {
        expect(product.deadlineAt!.getTime()).toBeLessThan(FIXED_NOW.getTime());
      }
    }

    const allVariants = await t.db.select().from(productVariants);
    for (const product of allProducts) {
      expect(allVariants.some((v) => v.productId === product.id)).toBe(true);
    }
    expect(allVariants.some((v) => v.size === null && v.color === null)).toBe(true);
    expect(allVariants.some((v) => v.stock === 0)).toBe(true);
    expect(allVariants.some((v) => v.stock === null)).toBe(true);
    expect(allVariants.some((v) => !v.isActive)).toBe(true);

    const allOrders = await t.db.select().from(orders);
    const allItems = await t.db.select().from(orderItems);
    expect(new Set(allOrders.map((o) => o.status))).toEqual(new Set(["pending", "paid", "rejected", "cancelled"]));
    expect(new Set(allOrders.map((o) => o.method))).toEqual(new Set(["transfer", "cash"]));
    expect(allOrders.some((o) => o.shopId === shopAId)).toBe(true);
    expect(allOrders.some((o) => o.shopId === shopBId)).toBe(true);

    for (const order of allOrders) {
      expect(order.pickupCode).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
      if (order.decidedAt) expect(order.decidedAt.getTime()).toBeGreaterThanOrEqual(order.createdAt.getTime());

      if (order.method === "transfer") {
        expect(() => checkImageKey(order.screenshotKey!, "payment", order.shopId, order.buyerId)).not.toThrow();
        const account = accountById.get(order.paymentAccountId!)!;
        if (account.archivedAt) expect(order.createdAt.getTime()).toBeLessThan(account.archivedAt.getTime());
      }

      const items = allItems.filter((item) => item.orderId === order.id);
      expect(items.length).toBeGreaterThan(0);
      const computedTotal = items.reduce((sum, item) => sum + item.unitPriceCentavos * item.quantity, 0);
      expect(order.totalCentavos).toBe(computedTotal);

      for (const item of items) {
        const product = productById.get(item.productId)!;
        if (product.deadlineAt) {
          expect(order.createdAt.getTime()).toBeLessThan(product.deadlineAt.getTime());
        }
        if (item.pickedUpAt) expect(item.pickedUpAt.getTime()).toBeGreaterThanOrEqual(order.decidedAt!.getTime());
        if (item.refundedAt) expect(item.refundedAt.getTime()).toBeGreaterThanOrEqual(item.refundDueAt!.getTime());
        for (const field of item.customValues) {
          if (field.label === "Student ID") expect(field.value).toMatch(/^00-0-0000\d$/);
        }
      }
    }

    // Covers pickup, refund due, refunded, and custom values across lines.
    expect(allItems.some((item) => item.pickedUpAt === null && item.refundDueAt === null)).toBe(true);
    expect(allItems.some((item) => item.pickedUpAt !== null && item.pickedUpBy !== null)).toBe(true);
    expect(allItems.some((item) => item.refundDueAt !== null && item.refundedAt === null)).toBe(true);
    expect(allItems.some((item) => item.refundedAt !== null && item.refundedBy !== null && item.refundNote)).toBe(true);
    expect(allItems.some((item) => item.customValues.length > 0)).toBe(true);

    // Covers a completed paid order and a fully refunded paid order.
    const paidOrders = allOrders.filter((o) => o.status === "paid");
    expect(paidOrders.some((o) => {
      const items = allItems.filter((item) => item.orderId === o.id);
      return items.every((item) => item.pickedUpAt !== null && item.refundDueAt === null);
    })).toBe(true);
    expect(paidOrders.some((o) => {
      const items = allItems.filter((item) => item.orderId === o.id);
      return items.every((item) => item.refundedAt !== null);
    })).toBe(true);

    // Covers pending transfer order containing a cancelled pre-order line (EB-012).
    const cancelledPreorderIds = new Set(allProducts.filter((p) => p.preorderStatus === "cancelled").map((p) => p.id));
    expect(allOrders.some((o) =>
      o.status === "pending" && allItems.some((item) => item.orderId === o.id && cancelledPreorderIds.has(item.productId)),
    )).toBe(true);
  });

  it("keeps both open pre-orders orderable through createOrder", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);
    const { shopAId, shopBId } = await seedSampleData(t.db, accounts);
    const [jersey] = await t.db.select().from(products)
      .where(and(eq(products.shopId, shopAId), eq(products.preorderStatus, "open")));
    const [jerseyVariant] = await t.db.select().from(productVariants)
      .where(eq(productVariants.productId, jersey.id));
    const [jacket] = await t.db.select().from(products)
      .where(and(eq(products.shopId, shopBId), eq(products.preorderStatus, "open")));
    const [jacketVariant] = await t.db.select().from(productVariants)
      .where(eq(productVariants.productId, jacket.id));

    await createOrder(t.db, {
      id: crypto.randomUUID(),
      shopId: shopAId,
      buyerId: accounts.buyer1.id,
      lines: [{ variantId: jerseyVariant.id, quantity: 1, customValues: { "jersey-name": "TEST" } }],
      payment: { method: "cash", takenBy: accounts.shopAStaff.id },
    });
    await createOrder(t.db, {
      id: crypto.randomUUID(),
      shopId: shopBId,
      buyerId: accounts.buyer2.id,
      lines: [{ variantId: jacketVariant.id, quantity: 1, customValues: { "student-id": "00-0-00009" } }],
      payment: { method: "cash", takenBy: accounts.shopBStaff.id },
    });
  });

  it("keeps shop access isolated between Test Shop A, Test Shop B, buyers, and admins", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);
    const { shopAId, shopBId } = await seedSampleData(t.db, accounts, FIXED_NOW);

    expect(await hasShopRole(t.db, accounts.shopAOwner.id, shopAId, "owner")).toBe(true);
    expect(await hasShopRole(t.db, accounts.shopAOwner.id, shopBId, "staff")).toBe(false);
    expect(await hasShopRole(t.db, accounts.shopAStaff.id, shopAId, "staff")).toBe(true);
    expect(await hasShopRole(t.db, accounts.shopAStaff.id, shopAId, "owner")).toBe(false);
    expect(await hasShopRole(t.db, accounts.shopAStaff.id, shopBId, "staff")).toBe(false);

    expect(await hasShopRole(t.db, accounts.shopBOwner.id, shopBId, "owner")).toBe(true);
    expect(await hasShopRole(t.db, accounts.shopBOwner.id, shopAId, "staff")).toBe(false);
    expect(await hasShopRole(t.db, accounts.shopBStaff.id, shopBId, "staff")).toBe(true);
    expect(await hasShopRole(t.db, accounts.shopBStaff.id, shopBId, "owner")).toBe(false);
    expect(await hasShopRole(t.db, accounts.shopBStaff.id, shopAId, "staff")).toBe(false);

    for (const buyer of [accounts.buyer1, accounts.buyer2]) {
      expect(await hasShopRole(t.db, buyer.id, shopAId, "staff")).toBe(false);
      expect(await hasShopRole(t.db, buyer.id, shopBId, "staff")).toBe(false);
    }

    const adminProfiles = await t.db.select().from(profiles).where(eq(profiles.isAdmin, true));
    expect(new Set(adminProfiles.map((p) => p.id))).toEqual(new Set([accounts.admin1.id, accounts.admin2.id]));
  });

  it("is idempotent and leaves existing shop mutations untouched on re-run", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);
    await seedSampleData(t.db, accounts, FIXED_NOW);
    const before = await tableCounts(t);

    const [variant] = await t.db.select().from(productVariants).where(eq(productVariants.size, "M")).limit(1);
    await t.db.update(productVariants).set({ stock: 3 }).where(eq(productVariants.id, variant.id));

    await seedSampleData(t.db, accounts, FIXED_NOW);

    expect(await tableCounts(t)).toEqual(before);
    const [afterVariant] = await t.db.select().from(productVariants).where(eq(productVariants.id, variant.id));
    expect(afterVariant.stock).toBe(3);
  });

  it("reuses pre-existing dev shops, providers, and promotes previously signed-in admins", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);

    // Simulate ebisu-dev where shops, profiles, members, and a provider already exist.
    await t.db.insert(profiles).values({
      id: accounts.admin1.id,
      email: accounts.admin1.email,
      name: "Existing Admin Name",
      isAdmin: false,
    });
    const existingShopAId = await t.addShop({ slug: "test-shop-a", name: "Test Shop A", description: null });
    const existingShopBId = await t.addShop({ slug: "test-shop-b", name: "Test Shop B", description: "Custom bio" });
    const existingGcashId = await t.addProvider({ name: "GCash", normalizedName: "gcash", isActive: true });

    const seeded = await seedSampleData(t.db, accounts, FIXED_NOW);

    expect(seeded).toEqual({ shopAId: existingShopAId, shopBId: existingShopBId });
    const [admin1] = await t.db.select().from(profiles).where(eq(profiles.id, accounts.admin1.id));
    expect(admin1).toMatchObject({ name: "Existing Admin Name", isAdmin: true });

    const [shopA] = await t.db.select().from(shops).where(eq(shops.id, existingShopAId));
    const [shopB] = await t.db.select().from(shops).where(eq(shops.id, existingShopBId));
    expect(shopA.description).not.toBeNull();
    expect(shopB.description).toBe("Custom bio");

    const gcashAccounts = await t.db.select().from(paymentAccounts).where(eq(paymentAccounts.providerId, existingGcashId));
    expect(gcashAccounts.length).toBeGreaterThan(0);
  });

  it("refuses duplicate accounts across roles", async () => {
    const t = await createTestDb();
    const accounts = await createSeedAccounts(t);
    await expect(seedSampleData(t.db, { ...accounts, buyer2: accounts.buyer1 }, FIXED_NOW))
      .rejects.toMatchObject({ code: "duplicate_account" });
  });
});
