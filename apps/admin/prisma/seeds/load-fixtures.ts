import matter from "gray-matter";
import { existsSync, globSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { z } from "zod";

import type { Prisma } from "@/prisma/client";
import type { Credits } from "@/schemas/credits";
import type { Lyrics } from "@/types/lyrics";
import type { SongSeedInput } from "@/types/song";

import { CreditsSchema } from "@/schemas/credits";
import { ExternalLinksSchema } from "@/schemas/externalLinks";

export interface AlbumSeed {
  data: Prisma.AlbumCreateInput;
  tracks: Array<{ songId: string; trackNumber: number }>;
}

export interface SeedFixtures {
  songs: Array<SongSeedInput>;
  albums: Array<AlbumSeed>;
  lyrics: Array<Lyrics>;
}

export type LoadResult =
  | { ok: true; fixtures: SeedFixtures }
  | { ok: false; errors: Array<string> };

export interface SeedSteps {
  clear: () => Promise<void>;
  seed: (fixtures: SeedFixtures) => Promise<void>;
}

type DescriptionForms = string | Array<string | Array<string>> | null | undefined;

const text = z.string().nullish();

const releaseDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

const description = z
  .union([z.string(), z.array(z.union([z.string(), z.array(z.string())]))])
  .nullish();

const credits = z.preprocess(
  (value) => (Array.isArray(value) ? { credits: value } : value || undefined),
  CreditsSchema.optional(),
);

const externalLinks = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  ExternalLinksSchema,
);

const SongFileSchema = z.object({
  id: z.string().min(1),
  title: z.object({ english: z.string(), japanese: text }),
  length: z.string(),
  releaseDate,
  description,
  nicoId: text,
  youtubeId: text,
  coverArt: text,
  themeColor: text,
  credits,
  externalLinks,
});

const AlbumFileSchema = z.object({
  id: z.string().min(1),
  titleEnglish: z.string(),
  titleJapanese: text,
  releaseDate,
  type: z.enum(["single", "ep", "album"]),
  coverArt: text,
  tracks: z.array(z.object({ songId: z.string().min(1), trackNumber: z.number() })),
  credits,
  externalLinks,
});

const LyricsFrontmatterSchema = z.object({
  songId: z.string().min(1).optional(),
  language: z.string().min(1).optional(),
  translator: z.string().nullish(),
});

type SongFile = z.output<typeof SongFileSchema>;
type AlbumFile = z.output<typeof AlbumFileSchema>;

export function resolveCoverArt(
  path: string | null | undefined,
  cdnUrl: string | undefined,
): string {
  if (!path) {
    return "";
  }

  const cdn = (cdnUrl ?? "").replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (!cdn) {
    return normalizedPath;
  }
  return `${cdn}${normalizedPath}.webp`;
}

export function normalizeDescription(description: DescriptionForms): string {
  if (!description) {
    return "";
  }

  if (Array.isArray(description)) {
    return description
      .map((item) => (Array.isArray(item) ? item.join("\n") : item))
      .join("\n");
  }

  return description;
}

export function normalizeCredits(credits: Credits | undefined): Credits | "" {
  return credits ?? "";
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

function readJson<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  errors: Array<string>,
): z.output<Schema> | null {
  try {
    const parsed = schema.safeParse(JSON.parse(readFileSync(path, "utf8")));
    if (parsed.success) {
      return parsed.data;
    }
    errors.push(`${path}: ${describeIssues(parsed.error)}`);
  } catch (error) {
    errors.push(`${path}: ${String(error)}`);
  }
  return null;
}

function toSongSeed(
  song: SongFile,
  descriptionText: DescriptionForms,
  cdnUrl: string | undefined,
): SongSeedInput {
  const seed: SongSeedInput = {
    id: song.id,
    titleEnglish: song.title.english,
    length: song.length,
    releaseDate: new Date(song.releaseDate),
    description: normalizeDescription(descriptionText),
    nicoId: song.nicoId ?? null,
    youtubeId: song.youtubeId ?? null,
    coverArt: resolveCoverArt(song.coverArt, cdnUrl),
    themeColor: song.themeColor ?? null,
    credits: normalizeCredits(song.credits),
    externalLinks: song.externalLinks,
  };
  if (song.title.japanese !== undefined) {
    seed.titleJapanese = song.title.japanese;
  }
  return seed;
}

function toAlbumSeed(album: AlbumFile, cdnUrl: string | undefined): AlbumSeed {
  const data: Prisma.AlbumCreateInput = {
    id: album.id,
    titleEnglish: album.titleEnglish,
    releaseDate: new Date(album.releaseDate),
    type: album.type,
    coverArt: resolveCoverArt(album.coverArt, cdnUrl),
    credits: normalizeCredits(album.credits),
    externalLinks: album.externalLinks,
  };
  if (album.titleJapanese !== undefined) {
    data.titleJapanese = album.titleJapanese;
  }
  return { data, tracks: album.tracks };
}

function loadSongs(
  dir: string,
  cdnUrl: string | undefined,
  errors: Array<string>,
): Array<SongSeedInput> {
  return globSync(join(dir, "songs/**/meta.json")).flatMap((file) => {
    const song = readJson(file, SongFileSchema, errors);
    if (!song) {
      return [];
    }
    const descriptionPath = join(dirname(file), "description.md");
    try {
      const descriptionText = existsSync(descriptionPath)
        ? readFileSync(descriptionPath, "utf8").trim()
        : song.description;
      return [toSongSeed(song, descriptionText, cdnUrl)];
    } catch (error) {
      errors.push(`${descriptionPath}: ${String(error)}`);
      return [];
    }
  });
}

function loadAlbums(
  dir: string,
  cdnUrl: string | undefined,
  errors: Array<string>,
): Array<AlbumSeed> {
  const albumsDir = join(dir, "albums");
  try {
    return readdirSync(albumsDir)
      .filter((file) => file.endsWith(".json"))
      .flatMap((file) => {
        const album = readJson(join(albumsDir, file), AlbumFileSchema, errors);
        return album ? [toAlbumSeed(album, cdnUrl)] : [];
      });
  } catch (error) {
    errors.push(`${albumsDir}: ${String(error)}`);
    return [];
  }
}

function loadLyrics(dir: string, errors: Array<string>): Array<Lyrics> {
  return globSync(join(dir, "songs/**/lyrics/**/*.md")).flatMap((file) => {
    try {
      const { data, content } = matter(readFileSync(file, "utf8"));
      const frontmatter = LyricsFrontmatterSchema.safeParse(data);
      if (!frontmatter.success) {
        errors.push(`${file}: ${describeIssues(frontmatter.error)}`);
        return [];
      }

      const pathSongId = basename(dirname(dirname(file)));
      const songId = frontmatter.data.songId ?? pathSongId;
      if (songId !== pathSongId) {
        errors.push(
          `${file}: Lyrics songId mismatch: path=${pathSongId}, frontmatter=${songId}`,
        );
        return [];
      }

      return [
        {
          songId,
          language: frontmatter.data.language ?? basename(file, ".md"),
          translator: frontmatter.data.translator ?? null,
          lines: content
            .trim()
            .split("\n")
            .map((line) => line.trim()),
        },
      ];
    } catch (error) {
      errors.push(`${file}: ${String(error)}`);
      return [];
    }
  });
}

export function loadFixtures(
  dir: string,
  options: { cdnUrl?: string | undefined } = {},
): LoadResult {
  const errors: Array<string> = [];
  const songs = loadSongs(dir, options.cdnUrl, errors);
  const albums = loadAlbums(dir, options.cdnUrl, errors);
  const lyrics = loadLyrics(dir, errors);

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, fixtures: { songs, albums, lyrics } };
}

export async function seedWhenValid(
  dir: string,
  options: { cdnUrl?: string | undefined },
  steps: SeedSteps,
): Promise<Array<string>> {
  const loaded = loadFixtures(dir, options);
  if (!loaded.ok) {
    return loaded.errors;
  }
  await steps.clear();
  await steps.seed(loaded.fixtures);
  return [];
}
