const IMAGE_FORMAT = "webp";
const ACCEPTED_FORMATS = new Set(["jpg", "jpeg", "png", "webp", "avif", "mp4"]);
type ImageVariant = "minQuality" | "maxQuality";

/**
 * Checks whether the asset path already contains a supported image file
 * extension that should be preserved and not replaced with the default
 * WebP image format.
 *
 * Examples:
 * - `/images/photo.webp`  // true
 * - `avatars/user.jpg`  // true
 * - `albums/cover` // false
 *
 * @param path - Asset path or filename to inspect.
 * @returns `true` if the path ends with a supported image extension, otherwise `false`.
 */
function hasPreservedImageFormat(path: string) {
  const filename = path.split("/").at(-1);
  const extension = filename?.split(".").at(-1)?.toLowerCase();
  return extension ? ACCEPTED_FORMATS.has(extension) : false;
}

/**
 * Generates a CDN URL for a static asset.
 *
 * The provided path should be relative to the CDN root. Extensionless paths
 * use the configured image format, while explicit extensions are preserved.
 *
 * Example:
 * ```ts
 * getAssetUrl("songs/all-night-radio") // https://r2.ado.fan/songs/all-night-radio.webp
 * getAssetUrl("songs/all-night-radio.png") // https://r2.ado.fan/songs/all-night-radio.png
 * ```
 *
 * @param path Relative asset path without a leading slash.
 * @returns Fully qualified CDN URL.
 */
export const getAssetUrl = (path: string): string => {
  const normalizedPath = path.replace(/^\/+/, "");
  const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL?.replace(/\/+$/, "") ?? "";
  const extension = hasPreservedImageFormat(normalizedPath) ? "" : `.${IMAGE_FORMAT}`;

  return `${cdnUrl}/${normalizedPath}${extension}`;
};

/**
 * Generates the CDN URLs for an image's available quality variants.
 *
 * The provided path should be relative to the CDN root and must not include
 * a file extension. The standard image is treated as the maximum quality
 * version, while the `.min` suffix is used for the low-quality placeholder.
 *
 * Example:
 * ```ts
 * getImageUrls("songs/all-night-radio") // { minQuality: "<url>", maxQuality: "<url>" }
 * ```
 *
 * @param path Relative asset path without a leading slash or file extension.
 * @returns URLs for both the low-quality and maximum-quality image variants.
 */
export function getImageUrls(path: string): Record<ImageVariant, string> {
  const minQuality = getAssetUrl(`${path}.min`); // webp minified (70% compression)
  const maxQuality = getAssetUrl(path); // original format -> webp (no compression)
  return { minQuality, maxQuality };
}
