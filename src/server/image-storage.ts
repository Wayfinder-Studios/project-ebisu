import "server-only";

import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  IMAGE_URL_SECONDS, ImageError, MAX_IMAGE_BYTES, checkImage, checkImageKey,
  createImageKey, matchesImageBytes, type ImagePurpose, type ImageType,
} from "./image-rules";

function config() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_BUCKET, R2_PRIVATE_BUCKET, R2_PUBLIC_URL } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_BUCKET || !R2_PRIVATE_BUCKET || !R2_PUBLIC_URL) {
    throw new Error("R2 image storage is not configured");
  }
  return {
    publicBucket: R2_PUBLIC_BUCKET,
    privateBucket: R2_PRIVATE_BUCKET,
    publicUrl: R2_PUBLIC_URL,
    client: new S3Client({
      region: "auto",
      requestChecksumCalculation: "WHEN_REQUIRED",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    }),
  };
}

function bucket(purpose: ImagePurpose, storage: ReturnType<typeof config>) {
  return purpose === "payment" ? storage.privateBucket : storage.publicBucket;
}

/** Call only after checking the uploader's access to the shop. */
export async function createImageUpload(purpose: ImagePurpose, shopId: string, ownerId: string, type: string, size: number) {
  checkImage(type, size);
  const storage = config();
  const key = createImageKey(purpose, shopId, ownerId, type);
  const url = await getSignedUrl(storage.client, new PutObjectCommand({
    Bucket: bucket(purpose, storage), Key: key, ContentType: type, ContentLength: size,
  }), { expiresIn: IMAGE_URL_SECONDS, signableHeaders: new Set(["content-type"]) });
  return { key, url, expiresIn: IMAGE_URL_SECONDS, maxBytes: MAX_IMAGE_BYTES };
}

/** Call after checking access, before saving the key in a product, shop or order. */
export async function verifyUploadedImage(key: string, purpose: ImagePurpose, shopId: string, ownerId: string) {
  checkImageKey(key, purpose, shopId, ownerId);
  const extension = key.slice(key.lastIndexOf(".") + 1);
  const type: ImageType = extension === "jpg" ? "image/jpeg" : extension === "png" ? "image/png" : "image/webp";
  const storage = config();
  const target = { Bucket: bucket(purpose, storage), Key: key };
  try {
    const head = await storage.client.send(new HeadObjectCommand(target));
    checkImage(head.ContentType ?? "", head.ContentLength ?? 0);
    if (head.ContentType !== type) throw new ImageError("invalid_image");
    const object = await storage.client.send(new GetObjectCommand({ ...target, Range: "bytes=0-11" }));
    const bytes = await object.Body?.transformToByteArray();
    if (!bytes || !matchesImageBytes(type, bytes)) throw new ImageError("invalid_image");
  } catch (cause) {
    if (cause instanceof ImageError) throw cause;
    if (typeof cause === "object" && cause !== null && "name" in cause && cause.name === "NotFound") {
      throw new ImageError("missing_image");
    }
    throw cause;
  }
  return key;
}

/** Call with a key read from a public-image database field. */
export function publicImageUrl(key: string, purpose: Exclude<ImagePurpose, "payment">, shopId: string) {
  checkImageKey(key, purpose, shopId, key.split("/")[2] ?? "");
  const storage = config();
  const base = storage.publicUrl.endsWith("/") ? storage.publicUrl : `${storage.publicUrl}/`;
  return new URL(key.split("/").map(encodeURIComponent).join("/"), base).toString();
}

/** Call only after checking that the viewer is the buyer or this shop's staff. */
export async function privateImageUrl(key: string, shopId: string, buyerId: string) {
  checkImageKey(key, "payment", shopId, buyerId);
  const storage = config();
  return getSignedUrl(storage.client, new GetObjectCommand({ Bucket: storage.privateBucket, Key: key }), {
    expiresIn: IMAGE_URL_SECONDS,
  });
}
