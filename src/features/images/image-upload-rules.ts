import type { Db } from "@/db";
import { canUploadImage } from "@/server/image-access";
import { ImageError, type ImagePurpose } from "@/server/image-rules";
import { createImageUpload } from "@/server/image-storage";

/** Pass the authenticated user's ID. */
export async function issueImageUpload(db: Db, userId: string, purpose: ImagePurpose, shopId: string, type: string, size: number) {
  if (!(await canUploadImage(db, userId, purpose, shopId))) throw new ImageError("access_denied");
  return createImageUpload(purpose, shopId, userId, type, size);
}
