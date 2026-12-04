const DEFAULT_CDN_URL = "https://r2.ado.fan";
const ABSOLUTE_URL = /^https?:\/\//i;

export function isWebUrl(url: string): boolean {
  return ABSOLUTE_URL.test(url);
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
  return `${cdnUrl}${normalizedPath}.webp`;
}
