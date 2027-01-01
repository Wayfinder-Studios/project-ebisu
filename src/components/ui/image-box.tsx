"use client";

import { ImageOffIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const ratios = {
  "4/3": "aspect-4/3",
  "16/9": "aspect-video",
  "3/1": "aspect-3/1",
  square: "aspect-square",
};

type ImageBoxProps = {
  src: string | null | undefined;
  alt: string;
  ratio?: keyof typeof ratios;
  className?: string;
};

/** Reserves the image's space up front and shows a placeholder when the photo is missing or fails to load. */
function ImageBox({ src, alt, ratio = "4/3", className }: ImageBoxProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const missing = !src || failedSrc === src;

  return (
    <div data-slot="image-box" className={cn("relative overflow-hidden bg-muted", ratios[ratio], className)}>
      {missing ? (
        <div
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-muted-foreground"
        >
          <ImageOffIcon className="size-6" aria-hidden />
          <span className="text-xs" aria-hidden>
            No photo
          </span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- public R2 URLs are already sized on upload
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}

export { ImageBox };
