import "server-only";

import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { countInvitations, listMemberShops } from "./member-rules";

/** `userId` must be the signed-in person. */
export const getMyShops = cache((userId: string) => listMemberShops(db, userId));

/** `userId` must be the signed-in person. */
export const getInvitationCount = cache((userId: string) => countInvitations(db, userId));

/** Call after `requireShopRole` for this shop. */
export const getShop = cache(async (shopId: string) => {
  const [shop] = await db.select({ id: shops.id, name: shops.name, isActive: shops.isActive })
    .from(shops).where(eq(shops.id, shopId));
  return shop;
});
