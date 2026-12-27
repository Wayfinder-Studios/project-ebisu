import { randomUUID } from "node:crypto";
import { MAX_IMAGE_BYTES } from "@/lib/image-policy";

export { MAX_IMAGE_BYTES } from "@/lib/image-policy";
export const IMAGE_URL_SECONDS = 60;

export type ImagePurpose = "product" | "shop-logo" | "shop-banner" | "payment";
export type ImageType = "image/jpeg" | "image/png" | "image/webp";

const extensions: Record<ImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class ImageError extends Error {
  constructor(readonly code: "invalid_image" | "invalid_key" | "missing_image" | "access_denied") {
    super(code);
  }
}

export function checkImage(type: string, size: number): asserts type is ImageType {
  if (!(type in extensions) || !Number.isSafeInteger(size) || size < 1 || size > MAX_IMAGE_BYTES) {
    throw new ImageError("invalid_image");
  }
}

export function createImageKey(purpose: ImagePurpose, shopId: string, ownerId: string, type: ImageType) {
  return `${purpose}/${shopId}/${ownerId}/${randomUUID()}.${extensions[type]}`;
}

export function checkImageKey(key: string, purpose: ImagePurpose, shopId: string, ownerId: string) {
  const prefix = `${purpose}/${shopId}/${ownerId}/`;
  if (!key.startsWith(prefix) || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key.slice(prefix.length))) {
    throw new ImageError("invalid_key");
  }
}

export function matchesImageBytes(type: ImageType, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
    && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
}
