import { and, eq, isNotNull } from "drizzle-orm";
import type { Db } from "@/db";
import { shopMembers } from "@/db/schema";

export type ShopRole = "owner" | "staff";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Owners can do everything staff can. Pending invitations give no access. */
export async function hasShopRole(db: Db, userId: string, shopId: string, needed: ShopRole) {
  if (!UUID.test(shopId)) return false;
  const [member] = await db
    .select({ role: shopMembers.role })
    .from(shopMembers)
    .where(and(eq(shopMembers.shopId, shopId), eq(shopMembers.userId, userId), isNotNull(shopMembers.acceptedAt)));
  return member !== undefined && (member.role === "owner" || needed === "staff");
}
