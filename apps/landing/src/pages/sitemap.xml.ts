import type { APIRoute } from "astro";

import { getCatalog } from "@/shared/lib/content";
import { buildSitemapXml } from "@/shared/lib/sitemap";

export const GET: APIRoute = async () => {
  const { songs, lyrics } = await getCatalog();
  const lyricsPages = [...lyrics].flatMap(([songId, entries]) =>
    entries.map(({ language }) => ({ songId, language })),
  );
  return new Response(buildSitemapXml({ songs, lyricsPages, now: new Date() }), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
