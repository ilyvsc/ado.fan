import type { APIRoute } from "astro";

import { SEO_BASE_URL } from "@/shared/lib/seo";

const ROBOTS = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /admin/",
  "Disallow: /api/",
  `Sitemap: ${SEO_BASE_URL}/sitemap.xml`,
  "",
].join("\n");

export const GET: APIRoute = () => new Response(ROBOTS);
