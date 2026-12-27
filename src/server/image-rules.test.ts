import { expect, it } from "vitest";
import { ImageError, MAX_IMAGE_BYTES, checkImage, checkImageKey, createImageKey, matchesImageBytes } from "./image-rules";

it("accepts only supported images within the size limit", () => {
  expect(MAX_IMAGE_BYTES).toBe(15 * 1024 * 1024);
  for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(() => checkImage(type, MAX_IMAGE_BYTES)).not.toThrow();
  for (const [type, size] of [["image/svg+xml", 100], ["image/png", 0], ["image/png", MAX_IMAGE_BYTES + 1]]) {
    expect(() => checkImage(type as string, size as number)).toThrowError(ImageError);
  }
});

it("binds an image key to its purpose, shop and uploader", () => {
  const key = createImageKey("payment", "shop-a", "buyer-a", "image/png");
  expect(() => checkImageKey(key, "payment", "shop-a", "buyer-a")).not.toThrow();
  for (const [purpose, shop, owner] of [["product", "shop-a", "buyer-a"], ["payment", "shop-b", "buyer-a"], ["payment", "shop-a", "buyer-b"]] as const) {
    expect(() => checkImageKey(key, purpose, shop, owner)).toThrowError(ImageError);
  }
  expect(() => checkImageKey("payment/shop-a/buyer-a/../other.png", "payment", "shop-a", "buyer-a")).toThrowError(ImageError);
});

it("checks image signatures, not only client supplied MIME types", () => {
  expect(matchesImageBytes("image/png", Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
  expect(matchesImageBytes("image/jpeg", Uint8Array.from([255, 216, 255]))).toBe(true);
  expect(matchesImageBytes("image/webp", new TextEncoder().encode("RIFF0000WEBP"))).toBe(true);
  expect(matchesImageBytes("image/png", new TextEncoder().encode("<svg></svg>"))).toBe(false);
});
