import "server-only";

import { notFound } from "next/navigation";
import { db } from "@/db";
import { requireUser } from "./auth";
import { screenshotForViewer } from "./image-access";
import { privateImageUrl } from "./image-storage";

export async function paymentScreenshotUrl(orderId: string) {
  const user = await requireUser();
  const order = await screenshotForViewer(db, user.id, orderId);
  if (!order) notFound();
  return privateImageUrl(order.key, order.shopId, order.buyerId);
}
