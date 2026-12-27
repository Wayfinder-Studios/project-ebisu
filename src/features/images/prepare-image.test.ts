import heic2any from "heic2any";
import { afterEach, expect, it, vi } from "vitest";
import { ImagePreparationError, prepareImage } from "./prepare-image";

vi.mock("heic2any", () => ({ default: vi.fn() }));

afterEach(() => vi.resetAllMocks());

it("keeps an iPhone JPEG unchanged", async () => {
  const file = new File(["jpeg"], "photo.jpeg", { type: "image/jpeg" });
  expect(await prepareImage(file)).toBe(file);
  expect(heic2any).not.toHaveBeenCalled();
});

it("converts an iPhone HEIC photo to a JPEG file", async () => {
  vi.mocked(heic2any).mockResolvedValue(new Blob(["converted"], { type: "image/jpeg" }));
  const file = new File(["heic"], "IMG_1001.HEIC", { type: "image/heic" });
  const result = await prepareImage(file);
  expect(result).toMatchObject({ name: "IMG_1001.jpg", type: "image/jpeg", size: 9 });
  expect(heic2any).toHaveBeenCalledWith({ blob: file, toType: "image/jpeg", quality: 0.85 });
});

it("recognizes a HEIF filename when iOS omits its MIME type", async () => {
  vi.mocked(heic2any).mockResolvedValue(new Blob(["jpg"], { type: "image/jpeg" }));
  const file = new File(["heif"], "photo.heif", { type: "" });
  expect((await prepareImage(file)).type).toBe("image/jpeg");
});

it("refuses unsupported files and conversion failures", async () => {
  await expect(prepareImage(new File(["svg"], "image.svg", { type: "image/svg+xml" })))
    .rejects.toMatchObject({ code: "unsupported_type" } satisfies Partial<ImagePreparationError>);
  vi.mocked(heic2any).mockRejectedValue(new Error("decode failed"));
  await expect(prepareImage(new File(["heic"], "photo.heic", { type: "image/heic" })))
    .rejects.toMatchObject({ code: "conversion_failed" } satisfies Partial<ImagePreparationError>);
});

it("checks the converted JPEG size before upload", async () => {
  vi.mocked(heic2any).mockResolvedValue({ type: "image/jpeg", size: 15 * 1024 * 1024 + 1 } as Blob);
  await expect(prepareImage(new File(["heic"], "photo.heic", { type: "image/heic" })))
    .rejects.toMatchObject({ code: "too_large" } satisfies Partial<ImagePreparationError>);
});

it("rejects an oversized source before converting", async () => {
  const file = new File([new Uint8Array(15 * 1024 * 1024 + 1)], "photo.heic", { type: "image/heic" });
  await expect(prepareImage(file)).rejects.toMatchObject({ code: "too_large" });
  expect(heic2any).not.toHaveBeenCalled();
});

it("refuses conversion output that is not a JPEG", async () => {
  vi.mocked(heic2any).mockResolvedValue(new Blob(["wrong"], { type: "image/png" }));
  await expect(prepareImage(new File(["heic"], "photo.heic", { type: "image/heic" })))
    .rejects.toMatchObject({ code: "conversion_failed" });
});
