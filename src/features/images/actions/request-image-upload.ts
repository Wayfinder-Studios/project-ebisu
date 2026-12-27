"use server";

import { z } from "zod";
import { db } from "@/db";
import { ImageError } from "@/server/image-rules";
import { requireUser } from "@/server/auth";
import { issueImageUpload } from "../image-upload-rules";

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
  try {
    return await issueImageUpload(db, user.id, purpose, shopId, type, size);
  } catch (cause) {
    if (cause instanceof ImageError && cause.code === "access_denied") return { error: "Image upload is unavailable." };
    if (cause instanceof ImageError && cause.code === "invalid_image") return { error: "Image must be 15 MiB or smaller." };
    throw cause;
  }
}
