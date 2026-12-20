import { beforeAll, expect, it } from "vitest";
import { shopMembers } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { hasShopRole } from "./shop-access";

let t: Awaited<ReturnType<typeof createTestDb>>;
let shop: string, otherShop: string, owner: string, staff: string, invited: string, otherStaff: string, buyer: string;

beforeAll(async () => {
  t = await createTestDb();
  [shop, otherShop] = [await t.addShop(), await t.addShop()];
  [owner, staff, invited, otherStaff, buyer] = [await t.addUser(), await t.addUser(), await t.addUser(), await t.addUser(), await t.addUser()];
  const acceptedAt = new Date();
  await t.db.insert(shopMembers).values([
    { shopId: shop, userId: owner, role: "owner", invitedBy: owner, acceptedAt },
    { shopId: shop, userId: staff, role: "staff", invitedBy: owner, acceptedAt },
    { shopId: shop, userId: invited, role: "owner", invitedBy: owner },
    { shopId: otherShop, userId: otherStaff, role: "owner", invitedBy: otherStaff, acceptedAt },
  ]);
});

it("lets owners do everything", async () => {
  expect(await hasShopRole(t.db, owner, shop, "owner")).toBe(true);
  expect(await hasShopRole(t.db, owner, shop, "staff")).toBe(true);
});

it("limits staff to staff work", async () => {
  expect(await hasShopRole(t.db, staff, shop, "staff")).toBe(true);
  expect(await hasShopRole(t.db, staff, shop, "owner")).toBe(false);
});

it("refuses other shops' members, buyers and people who haven't accepted", async () => {
  for (const user of [otherStaff, buyer, invited]) {
    expect(await hasShopRole(t.db, user, shop, "staff")).toBe(false);
  }
});

it("refuses a malformed shop id", async () => {
  expect(await hasShopRole(t.db, owner, "not-an-id", "staff")).toBe(false);
});
