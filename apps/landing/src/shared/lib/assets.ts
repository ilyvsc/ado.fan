const DEFAULT_CDN_URL = "https://r2.ado.fan";
const ABSOLUTE_URL = /^https?:\/\//i;
const KEPT_EXTENSION = /\.(?:jpe?g|png|webp|avif|mp4)$/i;

export function isWebUrl(url: string): boolean {
  return ABSOLUTE_URL.test(url);
}

export function webOrigin(url: string): string | undefined {
  return isWebUrl(url) && URL.canParse(url) ? new URL(url).origin : undefined;
}

export function assetUrl(path: string): string {
  if (!path || isWebUrl(path)) {
    return path;
  }
  const cdnUrl = (
    import.meta.env.PUBLIC_CDN_URL ||
    globalThis.process?.env.PUBLIC_CDN_URL ||
    DEFAULT_CDN_URL
  ).replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const extension = KEPT_EXTENSION.test(normalizedPath) ? "" : ".webp";
  return `${cdnUrl}${normalizedPath}${extension}`;
}
