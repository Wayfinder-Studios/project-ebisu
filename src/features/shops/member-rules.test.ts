import { and, eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { profiles, shopMembers } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { hasShopRole, type ShopRole } from "@/server/shop-access";
import { acceptInvitation, changeRole, deleteInvitation, inviteMember, removeMember } from "./member-rules";

let t: Awaited<ReturnType<typeof createTestDb>>;
let shopId: string, owner: string, person: string;
beforeAll(async () => { t = await createTestDb(); });
beforeEach(async () => {
  [shopId, owner, person] = [await t.addShop(), await t.addUser(), await t.addUser()];
  await addMember(owner, "owner");
});

async function addMember(userId: string, role: ShopRole, shop = shopId) {
  await t.db.insert(shopMembers).values({ shopId: shop, userId, role, invitedBy: owner, acceptedAt: new Date() });
}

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
    await addMember(person, "staff");
    await changeRole(t.db, shopId, person, "owner");
    expect(await roleOf(person)).toBe("owner");
    await changeRole(t.db, shopId, person, "staff");
    expect(await roleOf(person)).toBe("staff");
    await removeMember(t.db, shopId, person);
    expect(await roleOf(person)).toBeUndefined();
  });

  it("always include one owner, not counting staff, pending owners or other shops", async () => {
    await addMember(await t.addUser(), "staff");
    await addMember(person, "owner", await t.addShop());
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
    await addMember(person, "staff", otherShop);
    await refused(changeRole(t.db, shopId, person, "owner"), "not_a_member");
    await refused(removeMember(t.db, shopId, person), "not_a_member");
    expect(await roleOf(person, otherShop)).toBe("staff");
  });
});
