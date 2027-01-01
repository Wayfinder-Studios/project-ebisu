import { and, asc, count, eq, isNotNull, isNull } from "drizzle-orm";
import type { Db } from "@/db";
import { profiles, shopMembers, shops } from "@/db/schema";
import type { ShopRole } from "@/server/shop-access";

type MemberErrorCode = "no_account" | "already_added" | "no_invitation" | "not_a_member" | "last_owner";

export class MemberError extends Error {
  constructor(readonly code: MemberErrorCode) {
    super(code);
  }
}

type Invitation = { shopId: string; email: string; role: ShopRole; invitedBy: string };

/** Callers check that `invitedBy` is an owner of the shop, or an admin adding its first owner. */
export async function inviteMember(db: Db, { shopId, email, role, invitedBy }: Invitation) {
  const [person] = await db.select({ id: profiles.id }).from(profiles)
    .where(eq(profiles.email, email.trim().toLowerCase()));
  if (!person) throw new MemberError("no_account");
  const [invited] = await db.insert(shopMembers).values({ shopId, userId: person.id, role, invitedBy })
    .onConflictDoNothing().returning({ userId: shopMembers.userId });
  if (!invited) throw new MemberError("already_added");
}

/** `userId` must be the signed-in person. */
export async function acceptInvitation(db: Db, shopId: string, userId: string) {
  const [accepted] = await db.update(shopMembers).set({ acceptedAt: new Date() })
    .where(and(isRow(shopId, userId), isNull(shopMembers.acceptedAt)))
    .returning({ userId: shopMembers.userId });
  if (!accepted) throw new MemberError("no_invitation");
}

/** Declines or cancels. Callers check that the signed-in person is `userId` or an owner of the shop. */
export async function deleteInvitation(db: Db, shopId: string, userId: string) {
  const [deleted] = await db.delete(shopMembers)
    .where(and(isRow(shopId, userId), isNull(shopMembers.acceptedAt)))
    .returning({ userId: shopMembers.userId });
  if (!deleted) throw new MemberError("no_invitation");
}

/** Callers check that the signed-in person is an owner of the shop. */
export async function changeRole(db: Db, shopId: string, userId: string, role: ShopRole) {
  await db.transaction(async (tx) => {
    if (role !== "owner") await refuseLastOwner(tx, shopId, userId);
    const [changed] = await tx.update(shopMembers).set({ role })
      .where(and(isRow(shopId, userId), isNotNull(shopMembers.acceptedAt)))
      .returning({ userId: shopMembers.userId });
    if (!changed) throw new MemberError("not_a_member");
  });
}

/** Removes or leaves. Callers check that the signed-in person is `userId` or an owner of the shop. */
export async function removeMember(db: Db, shopId: string, userId: string) {
  await db.transaction(async (tx) => {
    await refuseLastOwner(tx, shopId, userId);
    const [removed] = await tx.delete(shopMembers)
      .where(and(isRow(shopId, userId), isNotNull(shopMembers.acceptedAt)))
      .returning({ userId: shopMembers.userId });
    if (!removed) throw new MemberError("not_a_member");
  });
}

/** `userId` must be the signed-in person. Keeps deactivated shops, so their history stays reachable. */
export async function listMemberShops(db: Db, userId: string) {
  return db
    .select({ id: shops.id, name: shops.name, logoKey: shops.logoKey, role: shopMembers.role, isActive: shops.isActive })
    .from(shopMembers)
    .innerJoin(shops, eq(shops.id, shopMembers.shopId))
    .where(and(eq(shopMembers.userId, userId), isNotNull(shopMembers.acceptedAt)))
    .orderBy(asc(shops.name));
}

/** `userId` must be the signed-in person. Returns null when the person isn't an accepted member. */
export async function getMemberShop(db: Db, shopId: string, userId: string) {
  const [shop] = await db
    .select({ id: shops.id, name: shops.name, logoKey: shops.logoKey, role: shopMembers.role, isActive: shops.isActive })
    .from(shopMembers)
    .innerJoin(shops, eq(shops.id, shopMembers.shopId))
    .where(and(eq(shopMembers.shopId, shopId), eq(shopMembers.userId, userId), isNotNull(shopMembers.acceptedAt)));
  return shop ?? null;
}

/** `userId` must be the signed-in person. Invitations to deactivated shops don't count. */
export async function countInvitations(db: Db, userId: string) {
  const [row] = await db.select({ total: count() })
    .from(shopMembers)
    .innerJoin(shops, eq(shops.id, shopMembers.shopId))
    .where(and(eq(shopMembers.userId, userId), isNull(shopMembers.acceptedAt), eq(shops.isActive, true)));
  return row.total;
}

function isRow(shopId: string, userId: string) {
  return and(eq(shopMembers.shopId, shopId), eq(shopMembers.userId, userId));
}

async function refuseLastOwner(tx: Db, shopId: string, userId: string) {
  // Without this lock, two owners leaving at once could both succeed.
  await tx.select({ id: shops.id }).from(shops).where(eq(shops.id, shopId)).for("no key update");
  const owners = await tx.select({ userId: shopMembers.userId }).from(shopMembers)
    .where(and(eq(shopMembers.shopId, shopId), eq(shopMembers.role, "owner"), isNotNull(shopMembers.acceptedAt)));
  if (owners.length === 1 && owners[0].userId === userId) throw new MemberError("last_owner");
}
