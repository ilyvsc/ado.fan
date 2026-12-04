import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { builtFiles, pageUrl, sitemapLocs } from "./check-site.ts";

interface VercelConfig {
  redirects?: Array<{
    source: string;
    destination: string;
    permanent?: boolean;
    statusCode?: number;
  }>;
}

const parseVercel: (json: string) => VercelConfig = JSON.parse;

export function mapLegacyUrl(url: string): string {
  return url.replace(/^(https?:\/\/[^/]+)\/lyrics(?=\/|$)(.*?)\/?$/, "$1/search$2");
}

function redirectsLyrics(vercel: string): boolean {
  const { redirects = [] } = parseVercel(vercel);
  return redirects.some(
    ({ source, destination, permanent = true, statusCode = 308 }) =>
      source === "/lyrics/:path*" &&
      destination === "/search/:path*" &&
      permanent &&
      (statusCode === 301 || statusCode === 308),
  );
}

export function checkUrls({
  baseline,
  files,
  vercel,
}: {
  baseline: string;
  files: ReadonlySet<string>;
  vercel?: string;
}) {
  const built = new Set(
    [...files].flatMap((file) => (file.endsWith(".html") ? [pageUrl(file)] : [])),
  );
  const locs = sitemapLocs(baseline);
  const missing = locs.filter((loc) => !built.has(new URL(mapLegacyUrl(loc)).href));
  const failures = missing.map((loc) => `${loc}: no built page at ${mapLegacyUrl(loc)}`);
  if (locs.length === 0) {
    failures.push("baseline sitemap lists no URLs");
  }
  if (vercel !== undefined && !redirectsLyrics(vercel)) {
    failures.push(
      "apps/landing/vercel.json: needs a permanent /lyrics/:path* to /search/:path* redirect",
    );
  }
  return { total: locs.length, mapped: locs.length - missing.length, failures };
}

if (import.meta.main) {
  const root = join(import.meta.dir, "..");
  const vercelPath = join(root, "apps", "landing", "vercel.json");
  const { total, mapped, failures } = checkUrls({
    baseline: readFileSync(
      join(root, "docs", "migration", "baseline-sitemap.xml"),
      "utf8",
    ),
    files: new Set(builtFiles().keys()),
    vercel: existsSync(vercelPath) ? readFileSync(vercelPath, "utf8") : undefined,
  });
  process.stdout.write(`${mapped} of ${total} legacy URLs map to a built page\n`);
  if (failures.length > 0) {
    process.stderr.write(`${failures.join("\n")}\n`);
    process.exit(1);
  }
}
