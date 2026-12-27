"use server";

import { z } from "zod";
import { db } from "@/db";
import { canUploadImage } from "@/server/image-access";
import { ImageError } from "@/server/image-rules";
import { createImageUpload } from "@/server/image-storage";
import { requireUser } from "@/server/auth";

const inputSchema = z.object({
  purpose: z.enum(["product", "shop-logo", "shop-banner", "payment"]),
  shopId: z.uuid(),
  type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive(),
});

export async function requestImageUpload(input: unknown) {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose a JPG, PNG or WebP image." };
  const { purpose, shopId, type, size } = parsed.data;
  if (!(await canUploadImage(db, user.id, purpose, shopId))) return { error: "Image upload is unavailable." };
  try {
    return await createImageUpload(purpose, shopId, user.id, type, size);
  } catch (cause) {
    if (cause instanceof ImageError && cause.code === "invalid_image") return { error: "Image must be 15 MiB or smaller." };
    throw cause;
  }
}
