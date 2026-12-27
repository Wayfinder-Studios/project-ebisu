import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { afterEach, expect, it, vi } from "vitest";
import { ImageError, MAX_IMAGE_BYTES, createImageKey } from "./image-rules";

vi.mock("server-only", () => ({}));

const { createImageUpload, verifyUploadedImage, publicImageUrl } = await import("./image-storage");

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function configure() {
  vi.stubEnv("R2_ACCOUNT_ID", "test");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test");
  vi.stubEnv("R2_PUBLIC_BUCKET", "public");
  vi.stubEnv("R2_PRIVATE_BUCKET", "private");
  vi.stubEnv("R2_PUBLIC_URL", "https://images.example.test");
}

it("signs upload content type and length without an empty-file checksum", async () => {
  configure();
  const { url } = await createImageUpload("product", "shop", "staff", "image/png", 100);
  const signed = new URL(url);
  expect(signed.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
  expect(signed.searchParams.has("x-amz-checksum-crc32")).toBe(false);
});

it("verifies uploaded bytes and metadata in the correct bucket", async () => {
  configure();
  const key = createImageKey("payment", "shop", "buyer", "image/png");
  const send = vi.spyOn(S3Client.prototype, "send").mockImplementation(async (command) => {
    if (command instanceof HeadObjectCommand) return { ContentType: "image/png", ContentLength: 100 } as never;
    if (command instanceof GetObjectCommand) return { Body: { transformToByteArray: async () => Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]) } } as never;
    throw new Error("Unexpected command");
  });
  expect(await verifyUploadedImage(key, "payment", "shop", "buyer")).toBe(key);
  expect(send.mock.calls[0][0]).toMatchObject({ input: { Bucket: "private", Key: key } });
  expect(send.mock.calls[1][0]).toMatchObject({ input: { Bucket: "private", Key: key, Range: "bytes=0-11" } });
});

it("refuses an oversized object and never reads its body", async () => {
  configure();
  const key = createImageKey("product", "shop", "staff", "image/jpeg");
  const send = vi.spyOn(S3Client.prototype, "send").mockResolvedValue({ ContentType: "image/jpeg", ContentLength: MAX_IMAGE_BYTES + 1 } as never);
  await expect(verifyUploadedImage(key, "product", "shop", "staff")).rejects.toMatchObject({ code: "invalid_image" } satisfies Partial<ImageError>);
  expect(send).toHaveBeenCalledTimes(1);
});

it("does not create public URLs for private or malformed keys", () => {
  configure();
  const key = createImageKey("product", "shop", "staff", "image/webp");
  expect(publicImageUrl(key, "product", "shop")).toContain("images.example.test/product/shop/staff/");
  expect(() => publicImageUrl(key, "shop-logo", "shop")).toThrowError(ImageError);
  expect(() => publicImageUrl("product/shop/staff/../escape.webp", "product", "shop")).toThrowError(ImageError);
});
