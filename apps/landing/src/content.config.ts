import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";

import {
  albumSchema,
  lyricsFrontmatterSchema,
  songMetaSchema,
} from "@/shared/schemas/content";

function files(pattern: string) {
  return glob({ pattern, base: "../../content", generateId: ({ entry }) => entry });
}

export const collections = {
  songs: defineCollection({
    loader: files("songs/**/meta.json"),
    schema: songMetaSchema,
  }),
  descriptions: defineCollection({ loader: files("songs/**/description.md") }),
  lyrics: defineCollection({
    loader: files("songs/**/lyrics/*.md"),
    schema: lyricsFrontmatterSchema,
  }),
  albums: defineCollection({ loader: files("albums/*.json"), schema: albumSchema }),
};
