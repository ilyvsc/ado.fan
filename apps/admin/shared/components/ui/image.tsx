import type { ImageProps } from "next/image";

import NextImage from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

type Props = ImageProps & {
  lowQualitySrc?: string;
};

/**
 * Next.js Image component with optional progressive image loading.
 *
 * When a `lowQualitySrc` is provided, a low-resolution placeholder is rendered
 * immediately while the full-quality image loads in the background.
 *
 * This helps reduce perceived loading times and prevents abrupt image swaps,
 * for large assets served from the CDN. Once the full-quality image loads, it's removed from the DOM.
 *
 * Example:
 * ```tsx
 * const { minQuality, maxQuality } = getImageUrls(song.coverArt);
 *
 * <Image
 *   src={maxQuality}
 *   lowQualitySrc={minQuality}
 *   alt={song.title.english}
 *   width={500}
 *   height={500}
 * />
 * ```
 *
 * @param lowQualitySrc Optional low-quality image.
 * @param props All standard Next.js Image props.
 * @returns Next.js Image component.
 */
export function Image({ className, lowQualitySrc, ...props }: Props) {
  const [isImageLoading, setImageLoading] = useState(false);

  if (!lowQualitySrc) {
    return <NextImage {...props} className={className} />;
  }

  return (
    <>
      <NextImage
        {...props}
        src={lowQualitySrc}
        className={cn(className, isImageLoading ? "opacity-0" : "opacity-100")}
      />

      <NextImage
        {...props}
        src={props.src}
        className={cn(
          className,
          "absolute inset-0 transition-opacity duration-300",
          isImageLoading ? "opacity-100" : "opacity-0",
        )}
        onLoad={() => {
          setImageLoading(true);
        }}
      />
    </>
  );
}
