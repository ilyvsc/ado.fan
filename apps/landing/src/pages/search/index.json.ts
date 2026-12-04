import type { APIRoute } from "astro";

import { buildSearchIndex } from "@/features/lyrics/search/search";
import { getSongs } from "@/shared/lib/content";

export const GET: APIRoute = async () =>
  Response.json(buildSearchIndex(await getSongs()));
