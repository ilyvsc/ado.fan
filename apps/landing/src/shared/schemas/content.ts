import { z } from "astro/zod";

import { CreditsSchema } from "./credits";
import { ExternalLinksSchema } from "./externalLinks";

const id = z.string().min(1);

const optionalText = z
  .string()
  .nullish()
  .transform((value) => value || undefined);

const japaneseTitle = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const releaseDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date")
  .transform((value) => new Date(value).toISOString().slice(0, 10));

const description = z
  .union([z.string(), z.array(z.union([z.string(), z.array(z.string())]))])
  .nullish()
  .transform((value) => {
    const text = Array.isArray(value)
      ? value.map((item) => (Array.isArray(item) ? item.join("\n") : item)).join("\n")
      : value;
    return text || undefined;
  });

const credits = z.preprocess(
  (value) => (Array.isArray(value) ? { credits: value } : value || undefined),
  CreditsSchema.optional(),
);

const externalLinks = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  ExternalLinksSchema,
);

export const songMetaSchema = z.object({
  id,
  title: z.object({ english: z.string().min(1), japanese: japaneseTitle }),
  length: z.string(),
  releaseDate,
  description,
  youtubeId: optionalText,
  nicoId: optionalText,
  coverArt: optionalText,
  themeColor: optionalText,
  credits,
  externalLinks,
});

export const lyricsFrontmatterSchema = z.object({
  language: z.string().min(1),
  songId: id,
  translator: optionalText,
});

export const albumSchema = z.object({
  id,
  titleEnglish: z.string().min(1),
  titleJapanese: japaneseTitle,
  releaseDate,
  type: z.enum(["single", "ep", "album"]),
  coverArt: optionalText,
  tracks: z.array(
    z.object({
      songId: id,
      trackNumber: z.number().int(),
      isBonusTrack: z.boolean().optional(),
    }),
  ),
  credits,
  externalLinks,
});

export type SongMeta = z.output<typeof songMetaSchema>;
export type LyricsFrontmatter = z.output<typeof lyricsFrontmatterSchema>;
export type AlbumInput = z.output<typeof albumSchema>;
