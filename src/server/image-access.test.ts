import { expect, it } from "vitest";
import { orders, paymentAccounts, paymentProviders, shopMembers } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { canUploadImage, screenshotForViewer } from "./image-access";

it("allows only the shop's staff to upload product images and owners to upload branding", async () => {
  const t = await createTestDb();
  const [shopId, otherShop] = [await t.addShop(), await t.addShop()];
  const [owner, staff, outsider] = [await t.addUser(), await t.addUser(), await t.addUser()];
  await t.db.insert(shopMembers).values([
    { shopId, userId: owner, role: "owner", invitedBy: owner, acceptedAt: new Date() },
    { shopId, userId: staff, role: "staff", invitedBy: owner, acceptedAt: new Date() },
  ]);
  expect(await canUploadImage(t.db, staff, "product", shopId)).toBe(true);
  expect(await canUploadImage(t.db, owner, "shop-logo", shopId)).toBe(true);
  expect(await canUploadImage(t.db, staff, "shop-banner", shopId)).toBe(false);
  expect(await canUploadImage(t.db, outsider, "product", shopId)).toBe(false);
  expect(await canUploadImage(t.db, staff, "product", otherShop)).toBe(false);
  expect(await canUploadImage(t.db, outsider, "payment", shopId)).toBe(true);
});

it("shows a private screenshot only to its buyer or that shop's staff", async () => {
  const t = await createTestDb();
  const [shopId, otherShop] = [await t.addShop(), await t.addShop()];
  const [buyer, staff, otherStaff] = [await t.addUser(), await t.addUser(), await t.addUser()];
  await t.db.insert(shopMembers).values([
    { shopId, userId: staff, role: "staff", invitedBy: staff, acceptedAt: new Date() },
    { shopId: otherShop, userId: otherStaff, role: "staff", invitedBy: otherStaff, acceptedAt: new Date() },
  ]);
  const [provider] = await t.db.insert(paymentProviders).values({ name: "Test", normalizedName: crypto.randomUUID() }).returning();
  const [account] = await t.db.insert(paymentAccounts).values({ shopId, providerId: provider.id, accountName: "Shop", accountNumber: "123" }).returning();
  const id = crypto.randomUUID();
  const key = `payment/${shopId}/${buyer}/${crypto.randomUUID()}.png`;
  await t.db.insert(orders).values({
    id, shopId, buyerId: buyer, pickupCode: id, method: "transfer", status: "pending", totalCentavos: 0,
    paymentAccountId: account.id, providerId: provider.id, paidToName: "Shop", paidToNumber: "123",
    reference: id, referenceNormalized: id, screenshotKey: key,
  });
  expect(await screenshotForViewer(t.db, buyer, id)).toMatchObject({ key });
  expect(await screenshotForViewer(t.db, staff, id)).toMatchObject({ key });
  expect(await screenshotForViewer(t.db, otherStaff, id)).toBeNull();
  expect(await screenshotForViewer(t.db, buyer, "not-an-id")).toBeNull();
});
