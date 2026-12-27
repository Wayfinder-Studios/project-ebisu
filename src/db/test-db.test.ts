import { and, eq, inArray } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { hasShopRole } from "@/server/shop-access";
import { orderItems, orders, paymentAccounts, paymentProviders, products, productVariants, profiles, shopMembers, shops } from "./schema";
import { createTestDb } from "./test-db";

let t: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => { t = await createTestDb(); });

it("creates separate, isolated databases", async () => {
  const first = await createTestDb();
  const second = await createTestDb();

  await first.addUser();

  expect(await first.db.select().from(profiles)).toHaveLength(1);
  expect(await second.db.select().from(profiles)).toHaveLength(0);
});

it("works when helpers are destructured", async () => {
  const { addShop, addUser, addPaymentAccount, addOrder } = t;
  const [shopId, buyerId] = [await addShop(), await addUser()];
  const account = await addPaymentAccount(shopId);
  const transferOrderId = await addOrder(shopId, buyerId, { overrides: { method: "transfer" } });
  const cashOrderId = await addOrder(shopId, buyerId);

  expect(account.providerId).toBeTruthy();
  expect(transferOrderId).toBeTruthy();
  expect(cashOrderId).toBeTruthy();
});

describe("addUser", () => {
  it("creates unique non-admin users by default", async () => {
    const [firstId, secondId] = [await t.addUser(), await t.addUser()];
    const rows = await t.db.select().from(profiles).where(inArray(profiles.id, [firstId, secondId]));

    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.email)).size).toBe(2);
    for (const row of rows) expect(row.isAdmin).toBe(false);
  });

  it("applies profile overrides", async () => {
    const id = await t.addUser({ email: "admin@example.com", name: "Admin", isAdmin: true });
    const [row] = await t.db.select().from(profiles).where(eq(profiles.id, id));

    expect(row).toMatchObject({ id, email: "admin@example.com", name: "Admin", isAdmin: true });
  });
});

describe("addShop", () => {
  it("creates active shops with unique slugs by default", async () => {
    const [firstId, secondId] = [await t.addShop(), await t.addShop()];
    const rows = await t.db.select().from(shops).where(inArray(shops.id, [firstId, secondId]));

    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.slug)).size).toBe(2);
    for (const row of rows) expect(row.isActive).toBe(true);
  });

  it("applies shop overrides", async () => {
    const id = await t.addShop({ slug: "closed-org", name: "Closed Org", isActive: false });
    const [row] = await t.db.select().from(shops).where(eq(shops.id, id));

    expect(row).toMatchObject({ id, slug: "closed-org", name: "Closed Org", isActive: false });
  });
});

describe("addMember", () => {
  it("adds an accepted shop member by default", async () => {
    const [shopId, userId] = [await t.addShop(), await t.addUser()];
    await t.addMember(shopId, userId, "owner");

    const [row] = await t.db.select().from(shopMembers)
      .where(and(eq(shopMembers.shopId, shopId), eq(shopMembers.userId, userId)));
    expect(row).toMatchObject({ shopId, userId, role: "owner" });
    expect(row.acceptedAt).not.toBeNull();
    expect(await hasShopRole(t.db, userId, shopId, "owner")).toBe(true);
  });

  it("supports pending invitations", async () => {
    const [shopId, ownerId, invitedId] = [await t.addShop(), await t.addUser(), await t.addUser()];
    await t.addMember(shopId, invitedId, "staff", { invitedBy: ownerId, acceptedAt: null });

    const [row] = await t.db.select().from(shopMembers)
      .where(and(eq(shopMembers.shopId, shopId), eq(shopMembers.userId, invitedId)));
    expect(row).toMatchObject({ shopId, userId: invitedId, role: "staff", invitedBy: ownerId, acceptedAt: null });
    expect(await hasShopRole(t.db, invitedId, shopId, "staff")).toBe(false);
  });
});

describe("addProvider", () => {
  it("creates unique active payment providers by default", async () => {
    const [firstId, secondId] = [await t.addProvider(), await t.addProvider()];
    const rows = await t.db.select().from(paymentProviders).where(inArray(paymentProviders.id, [firstId, secondId]));

    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.normalizedName)).size).toBe(2);
    for (const row of rows) expect(row.isActive).toBe(true);
  });
});

describe("addPaymentAccount", () => {
  it("creates a payment account with an auto-created provider when none is given", async () => {
    const shopId = await t.addShop();
    const account = await t.addPaymentAccount(shopId);

    const [saved] = await t.db.select().from(paymentAccounts).where(eq(paymentAccounts.id, account.id));
    const [provider] = await t.db.select().from(paymentProviders).where(eq(paymentProviders.id, account.providerId));
    expect(saved).toMatchObject({ shopId, providerId: provider.id, archivedAt: null });
  });

  it("links a payment account to an existing provider when providerId is passed", async () => {
    const [shopA, shopB, providerId] = [await t.addShop(), await t.addShop(), await t.addProvider()];
    const first = await t.addPaymentAccount(shopA, { providerId });
    const second = await t.addPaymentAccount(shopB, { providerId });

    expect(first.providerId).toBe(providerId);
    expect(second.providerId).toBe(providerId);
  });

  it("treats an explicit undefined providerId like an omitted one", async () => {
    const shopId = await t.addShop();
    const account = await t.addPaymentAccount(shopId, { providerId: undefined });

    const [provider] = await t.db.select().from(paymentProviders).where(eq(paymentProviders.id, account.providerId));
    expect(provider.id).toBe(account.providerId);
  });
});

describe("addProduct", () => {
  it("creates a live product by default and applies overrides", async () => {
    const shopId = await t.addShop();
    const defaultId = await t.addProduct(shopId);
    const deadlineAt = new Date(Date.now() + 3_600_000);
    const customFields = [{ id: "name", label: "Jersey name", required: true }];
    const preorderId = await t.addProduct(shopId, {
      name: "Jersey",
      status: "draft",
      deadlineAt,
      preorderStatus: "open",
      moq: 20,
      customFields,
    });

    const [defaultRow] = await t.db.select().from(products).where(eq(products.id, defaultId));
    const [preorderRow] = await t.db.select().from(products).where(eq(products.id, preorderId));
    expect(defaultRow).toMatchObject({ shopId, status: "live", deadlineAt: null, preorderStatus: null });
    expect(preorderRow).toMatchObject({
      shopId,
      name: "Jersey",
      status: "draft",
      preorderStatus: "open",
      moq: 20,
      customFields,
    });
  });
});

describe("addVariant", () => {
  it("creates multiple variants for the same product without colliding", async () => {
    const productId = await t.addProduct(await t.addShop());
    const [firstId, secondId] = [await t.addVariant(productId), await t.addVariant(productId)];
    const rows = await t.db.select().from(productVariants).where(inArray(productVariants.id, [firstId, secondId]));

    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.size)).size).toBe(2);
    for (const row of rows) expect(row).toMatchObject({ productId, priceCentavos: 25000, stock: 5, isActive: true });
  });

  it("applies variant overrides for sold-out, unlimited stock and custom price", async () => {
    const productId = await t.addProduct(await t.addShop());
    const soldOutId = await t.addVariant(productId, { size: "S", stock: 0, priceCentavos: 15000 });
    const unlimitedId = await t.addVariant(productId, { size: "L", color: "Blue", stock: null, priceCentavos: 35000 });

    const [soldOut] = await t.db.select().from(productVariants).where(eq(productVariants.id, soldOutId));
    const [unlimited] = await t.db.select().from(productVariants).where(eq(productVariants.id, unlimitedId));
    expect(soldOut).toMatchObject({ size: "S", stock: 0, priceCentavos: 15000 });
    expect(unlimited).toMatchObject({ size: "L", color: "Blue", stock: null, priceCentavos: 35000 });
  });
});

describe("addOrder", () => {
  it("creates a valid paid cash order with items", async () => {
    const [shopId, buyerId] = [await t.addShop(), await t.addUser()];
    const productId = await t.addProduct(shopId);
    const variantId = await t.addVariant(productId);
    const orderId = await t.addOrder(shopId, buyerId, {
      items: [{ variantId, quantity: 2, unitPriceCentavos: 20000 }],
    });

    const [order] = await t.db.select().from(orders).where(eq(orders.id, orderId));
    const items = await t.db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    expect(order).toMatchObject({ id: orderId, shopId, buyerId, method: "cash", status: "paid", totalCentavos: 40000 });
    expect(items).toMatchObject([{ variantId, productId, quantity: 2, unitPriceCentavos: 20000 }]);
  });

  it("reads product name, variant label and price from the variant and accepts item overrides", async () => {
    const [shopId, buyerId] = [await t.addShop(), await t.addUser()];
    const productId = await t.addProduct(shopId, { name: "Jersey" });
    const variantId = await t.addVariant(productId, { size: "XL", color: "Green", priceCentavos: 15000 });
    const refundDueAt = new Date();
    const customValues = [{ label: "Jersey name", value: "CRUZ" }];
    const orderId = await t.addOrder(shopId, buyerId, {
      items: [{ variantId, quantity: 2, customValues, refundDueAt }],
    });

    const [order] = await t.db.select().from(orders).where(eq(orders.id, orderId));
    const [item] = await t.db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    expect(order.totalCentavos).toBe(30000);
    expect(item).toMatchObject({
      variantId,
      productId,
      productName: "Jersey",
      variantLabel: "XL / Green",
      unitPriceCentavos: 15000,
      quantity: 2,
      customValues,
      refundDueAt,
    });
  });

  it("creates a valid pending transfer order", async () => {
    const [shopId, buyerId] = [await t.addShop(), await t.addUser()];
    const orderId = await t.addOrder(shopId, buyerId, { overrides: { method: "transfer" } });

    const [order] = await t.db.select().from(orders).where(eq(orders.id, orderId));
    expect(order).toMatchObject({ id: orderId, shopId, buyerId, method: "transfer", status: "pending", screenshotKey: "key" });
    expect(order.paymentAccountId).not.toBeNull();
    expect(order.providerId).not.toBeNull();
    expect(order.referenceNormalized).not.toBeNull();
  });

  it("copies provider and account details when paymentAccountId is passed", async () => {
    const [shopId, buyerId] = [await t.addShop(), await t.addUser()];
    const account = await t.addPaymentAccount(shopId, { accountName: "Real Name", accountNumber: "0999" });
    const orderId = await t.addOrder(shopId, buyerId, {
      overrides: { method: "transfer", paymentAccountId: account.id },
    });

    const [order] = await t.db.select().from(orders).where(eq(orders.id, orderId));
    expect(order).toMatchObject({
      paymentAccountId: account.id,
      providerId: account.providerId,
      paidToName: "Real Name",
      paidToNumber: "0999",
    });
  });

  it("sets decidedBy and decidedAt for paid orders and allows overriding decidedBy", async () => {
    const [shopId, buyerId, staffId] = [await t.addShop(), await t.addUser(), await t.addUser()];
    const defaultOrderId = await t.addOrder(shopId, buyerId);
    const customOrderId = await t.addOrder(shopId, buyerId, { overrides: { decidedBy: staffId } });

    const [defaultOrder] = await t.db.select().from(orders).where(eq(orders.id, defaultOrderId));
    const [customOrder] = await t.db.select().from(orders).where(eq(orders.id, customOrderId));
    expect(defaultOrder.decidedBy).not.toBeNull();
    expect(defaultOrder.decidedAt).not.toBeNull();
    expect(customOrder.decidedBy).toBe(staffId);
    expect(customOrder.decidedAt).not.toBeNull();
  });
});
