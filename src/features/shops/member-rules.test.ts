import { and, eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { profiles, shopMembers } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { hasShopRole, type ShopRole } from "@/server/shop-access";
import {
  acceptInvitation,
  changeRole,
  countInvitations,
  deleteInvitation,
  getMemberShop,
  inviteMember,
  listMemberShops,
  removeMember,
} from "./member-rules";

let t: TestDb;
let shopId: string, owner: string, person: string;
beforeAll(async () => { t = await createTestDb(); });
beforeEach(async () => {
  [shopId, owner, person] = [await t.addShop(), await t.addUser(), await t.addUser()];
  await t.addMember(shopId, owner, "owner");
});

async function invite(role: ShopRole = "staff") {
  const [{ email }] = await t.db.select().from(profiles).where(eq(profiles.id, person));
  await inviteMember(t.db, { shopId, email: ` ${email.toUpperCase()} `, role, invitedBy: owner });
}

async function roleOf(userId: string, shop = shopId) {
  const [member] = await t.db.select().from(shopMembers)
    .where(and(eq(shopMembers.shopId, shop), eq(shopMembers.userId, userId)));
  return member?.role;
}

const refused = (action: Promise<void>, code: string) => expect(action).rejects.toMatchObject({ code });

describe("invitations", () => {
  it("give the invited role only once accepted, and work once", async () => {
    await invite("owner");
    expect(await hasShopRole(t.db, person, shopId, "staff")).toBe(false);
    await acceptInvitation(t.db, shopId, person);
    expect(await hasShopRole(t.db, person, shopId, "owner")).toBe(true);
    await refused(acceptInvitation(t.db, shopId, person), "no_invitation");
  });

  it("need an existing account", async () => {
    await refused(inviteMember(t.db, { shopId, email: "nobody@example.com", role: "staff", invitedBy: owner }), "no_account");
  });

  it("refuse someone already invited or already a member", async () => {
    await invite();
    await refused(invite("owner"), "already_added");
    await acceptInvitation(t.db, shopId, person);
    await refused(invite("owner"), "already_added");
    expect(await roleOf(person)).toBe("staff");
  });

  it("can't be accepted once declined or cancelled, but can be sent again", async () => {
    await invite();
    await deleteInvitation(t.db, shopId, person);
    await refused(acceptInvitation(t.db, shopId, person), "no_invitation");
    await invite();
    expect(await roleOf(person)).toBe("staff");
  });

  it("can't be accepted for another shop or by someone else", async () => {
    await invite();
    await refused(acceptInvitation(t.db, await t.addShop(), person), "no_invitation");
    await refused(acceptInvitation(t.db, shopId, await t.addUser()), "no_invitation");
  });

  it("can't be deleted once accepted, which would skip the last owner check", async () => {
    await refused(deleteInvitation(t.db, shopId, owner), "no_invitation");
    expect(await roleOf(owner)).toBe("owner");
  });
});

describe("members", () => {
  it("can be promoted, demoted and removed", async () => {
    await t.addMember(shopId, person, "staff", { invitedBy: owner });
    await changeRole(t.db, shopId, person, "owner");
    expect(await roleOf(person)).toBe("owner");
    await changeRole(t.db, shopId, person, "staff");
    expect(await roleOf(person)).toBe("staff");
    await removeMember(t.db, shopId, person);
    expect(await roleOf(person)).toBeUndefined();
  });

  it("always include one owner, not counting staff, pending owners or other shops", async () => {
    await t.addMember(shopId, await t.addUser(), "staff", { invitedBy: owner });
    await t.addMember(await t.addShop(), person, "owner", { invitedBy: owner });
    await invite("owner");
    await refused(removeMember(t.db, shopId, owner), "last_owner");
    await refused(changeRole(t.db, shopId, owner, "staff"), "last_owner");
    expect(await roleOf(owner)).toBe("owner");
  });

  it("let an owner leave once another owner has accepted", async () => {
    await invite("owner");
    await acceptInvitation(t.db, shopId, person);
    await removeMember(t.db, shopId, owner);
    expect(await roleOf(owner)).toBeUndefined();
    await refused(removeMember(t.db, shopId, person), "last_owner");
  });

  it("don't include pending invitations", async () => {
    await invite();
    await refused(changeRole(t.db, shopId, person, "owner"), "not_a_member");
    await refused(removeMember(t.db, shopId, person), "not_a_member");
    expect(await roleOf(person)).toBe("staff");
  });

  it("of another shop are left alone", async () => {
    const otherShop = await t.addShop();
    await t.addMember(otherShop, person, "staff", { invitedBy: owner });
    await refused(changeRole(t.db, shopId, person, "owner"), "not_a_member");
    await refused(removeMember(t.db, shopId, person), "not_a_member");
    expect(await roleOf(person, otherShop)).toBe("staff");
  });
});

describe("a person's shop list", () => {
  it("lists accepted shops by name with the role held in each", async () => {
    const other = await t.addShop({ name: "Aardvark Org" });
    await t.addMember(other, owner, "staff");
    const shops = await listMemberShops(t.db, owner);
    expect(shops.map((s) => [s.id, s.role])).toEqual([[other, "staff"], [shopId, "owner"]]);
  });

  it("leaves out invitations and other people's shops", async () => {
    await invite();
    const stranger = await t.addUser();
    await t.addMember(await t.addShop(), stranger, "owner");
    expect(await listMemberShops(t.db, person)).toEqual([]);
  });

  it("keeps deactivated shops so staff can still reach their history", async () => {
    const closed = await t.addShop({ isActive: false });
    await t.addMember(closed, person, "staff", { invitedBy: owner });
    expect(await listMemberShops(t.db, person)).toEqual([
      { id: closed, name: "Test Shop", logoKey: null, role: "staff", isActive: false },
    ]);
  });

  it("loads one shop with the member's role and refuses outsiders or pending invites", async () => {
    await invite("staff");
    expect(await getMemberShop(t.db, shopId, owner)).toEqual({
      id: shopId,
      name: "Test Shop",
      logoKey: null,
      role: "owner",
      isActive: true,
    });
    expect(await getMemberShop(t.db, shopId, person)).toBeNull();
  });
});

describe("pending invitation count", () => {
  it("counts only invitations not yet accepted", async () => {
    await invite();
    const other = await t.addShop();
    await t.addMember(other, person, "owner", { invitedBy: owner, acceptedAt: null });
    expect(await countInvitations(t.db, person)).toBe(2);
    await acceptInvitation(t.db, shopId, person);
    expect(await countInvitations(t.db, person)).toBe(1);
  });

  it("ignores invitations to deactivated shops", async () => {
    const closed = await t.addShop({ isActive: false });
    await t.addMember(closed, person, "staff", { invitedBy: owner, acceptedAt: null });
    expect(await countInvitations(t.db, person)).toBe(0);
  });
});