import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { orders, shops } from "@/db/schema";
import { hasShopRole } from "./shop-access";
import type { ImagePurpose } from "./image-rules";

/** The caller must supply the authenticated user's ID. */
export async function canUploadImage(db: Db, userId: string, purpose: ImagePurpose, shopId: string) {
  const [shop] = await db.select({ id: shops.id }).from(shops)
    .where(and(eq(shops.id, shopId), eq(shops.isActive, true)));
  if (!shop) return false;
  if (purpose === "payment") return true;
  return hasShopRole(db, userId, shopId, purpose === "product" ? "staff" : "owner");
}

/** The caller must supply the authenticated user's ID. */
export async function screenshotForViewer(db: Db, userId: string, orderId: string) {
  const [order] = await db.select({ shopId: orders.shopId, buyerId: orders.buyerId, key: orders.screenshotKey })
    .from(orders).where(eq(orders.id, orderId));
  if (!order?.key) return null;
  if (order.buyerId === userId || await hasShopRole(db, userId, order.shopId, "staff")) {
    return { ...order, key: order.key };
  }
  return null;
}
