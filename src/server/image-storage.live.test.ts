import { existsSync } from "node:fs";
import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { expect, it, vi } from "vitest";
import { createImageUpload, privateImageUrl, publicImageUrl, verifyUploadedImage } from "./image-storage";

vi.mock("server-only", () => ({}));

it.skipIf(process.env.RUN_R2_SMOKE !== "1")("uploads and reads real R2 images with browser CORS", async () => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const required = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PUBLIC_BUCKET", "R2_PRIVATE_BUCKET", "R2_PUBLIC_URL"];
  if (required.some((name) => !process.env[name])) throw new Error("R2 test settings are missing from .env.local");

  const origin = process.env.R2_TEST_ORIGIN ?? "http://localhost:3000";
  const client = new S3Client({
    region: "auto",
    requestChecksumCalculation: "WHEN_REQUIRED",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2+R2QAAAAASUVORK5CYII=", "base64");
  const shopId = crypto.randomUUID();
  const ownerId = crypto.randomUUID();
  const created: { bucket: string; key: string }[] = [];
  const preflights: { status: number; origin: string | null; methods: string | null }[] = [];

  try {
    for (const purpose of ["product", "payment"] as const) {
      const { key, url } = await createImageUpload(purpose, shopId, ownerId, "image/png", png.length);
      const bucket = purpose === "payment" ? process.env.R2_PRIVATE_BUCKET! : process.env.R2_PUBLIC_BUCKET!;
      created.push({ bucket, key });

      const preflight = await fetch(url, {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" },
      });
      preflights.push({
        status: preflight.status,
        origin: preflight.headers.get("access-control-allow-origin"),
        methods: preflight.headers.get("access-control-allow-methods"),
      });

      const wrongType = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/jpeg", Origin: origin }, body: png });
      expect(wrongType.ok, "R2 accepted a different content type").toBe(false);
      const wrongSize = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/png", Origin: origin }, body: Buffer.concat([png, Buffer.from([0])]) });
      expect(wrongSize.ok, "R2 accepted a different content length").toBe(false);

      const upload = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/png", Origin: origin }, body: png });
      expect(upload.ok).toBe(true);
      expect(await verifyUploadedImage(key, purpose, shopId, ownerId)).toBe(key);

      const readUrl = purpose === "payment" ? await privateImageUrl(key, shopId, ownerId) : publicImageUrl(key, purpose, shopId);
      const read = await fetch(readUrl);
      expect(read.ok).toBe(true);
      expect(Buffer.from(await read.arrayBuffer())).toEqual(png);
    }
    for (const preflight of preflights) {
      expect(preflight.status >= 200 && preflight.status < 300, `R2 CORS preflight returned ${preflight.status}`).toBe(true);
      expect([origin, "*"]).toContain(preflight.origin);
      expect(preflight.methods?.toUpperCase()).toContain("PUT");
    }
  } finally {
    for (const { bucket, key } of created) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }
    client.destroy();
  }
});
