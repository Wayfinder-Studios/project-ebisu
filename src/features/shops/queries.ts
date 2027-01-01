import "server-only";

import { cache } from "react";
import { db } from "@/db";
import { publicImageUrl } from "@/server/image-storage";
import type { ShopRole } from "@/server/shop-access";
import { countInvitations, getMemberShop, listMemberShops } from "./member-rules";

export type MemberShopSummary = {
  id: string;
  name: string;
  logoUrl: string | null;
  role: ShopRole;
  isActive: boolean;
};

function resolveLogoUrl(logoKey: string | null, shopId: string) {
  if (!logoKey) return null;
  if (!process.env.R2_PUBLIC_URL) return null;
  try {
    return publicImageUrl(logoKey, "shop-logo", shopId);
  } catch (cause) {
    console.error("Could not resolve shop logo URL:", cause);
    return null;
  }
}

function toSummary(row: {
  id: string;
  name: string;
  logoKey: string | null;
  role: ShopRole;
  isActive: boolean;
}): MemberShopSummary {
  return {
    id: row.id,
    name: row.name,
    logoUrl: resolveLogoUrl(row.logoKey, row.id),
    role: row.role,
    isActive: row.isActive,
  };
}

/** `userId` must be the signed-in person. */
export const getMyShops = cache(async (userId: string) => {
  const rows = await listMemberShops(db, userId);
  return rows.map(toSummary);
});

/** `userId` must be the signed-in person. */
export const getInvitationCount = cache((userId: string) => countInvitations(db, userId));

/** Call after `requireShopRole` for this shop. */
export const getShopForMember = cache(async (shopId: string, userId: string) => {
  const row = await getMemberShop(db, shopId, userId);
  return row ? toSummary(row) : null;
});
