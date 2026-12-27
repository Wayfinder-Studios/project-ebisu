import { MAX_IMAGE_BYTES } from "@/lib/image-policy";

const SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export class ImagePreparationError extends Error {
  constructor(readonly code: "unsupported_type" | "too_large" | "conversion_failed", options?: ErrorOptions) {
    super(code, options);
  }
}

/** Call in the browser before requesting an image upload URL. */
export async function prepareImage(file: File): Promise<File> {
  const isHeic = ["image/heic", "image/heif"].includes(file.type.toLowerCase())
    || (/\.(heic|heif)$/i.test(file.name) && !SUPPORTED_TYPES.includes(file.type));

  if (!isHeic) {
    if (!SUPPORTED_TYPES.includes(file.type)) throw new ImagePreparationError("unsupported_type");
    if (file.size < 1 || file.size > MAX_IMAGE_BYTES) throw new ImagePreparationError("too_large");
    return file;
  }

  if (file.size < 1 || file.size > MAX_IMAGE_BYTES) throw new ImagePreparationError("too_large");

  const { default: heic2any } = await import("heic2any");
  let converted: Blob | Blob[];
  try {
    converted = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.85 });
  } catch (cause) {
    throw new ImagePreparationError("conversion_failed", { cause });
  }

  const jpeg = Array.isArray(converted) ? converted[0] : converted;
  if (!jpeg || jpeg.type !== "image/jpeg") throw new ImagePreparationError("conversion_failed");
  if (jpeg.size < 1 || jpeg.size > MAX_IMAGE_BYTES) throw new ImagePreparationError("too_large");

  return new File([jpeg], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}
