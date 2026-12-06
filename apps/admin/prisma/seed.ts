import matter from "gray-matter";
import { existsSync, globSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { z } from "zod";

import type { LanguageCode } from "@/i18n/types";
import type { Credits } from "@/schemas/credits";
import type { AlbumDefinition } from "@/types/album";
import type { Lyrics } from "@/types/lyrics";
import type { Song, SongSeedInput } from "@/types/song";

import { serializeSongSeed } from "@/db/serialize";
import { assertCredits } from "@/schemas/credits";

import type { AlbumType } from "./generated/client";
import type { Prisma } from "./generated/client";

import { prisma } from "./client";

function loadJsonFile(path: string): Song | AlbumDefinition {
  return JSON.parse(readFileSync(path, "utf8"));
}

function loadJsonFilesFromDir(path: string): Array<unknown> {
  return readdirSync(path)
    .filter((f) => f.endsWith(".json"))
    .map((file) => loadJsonFile(join(path, file)));
}

function loadSongs(path: string): Array<Song> {
  const files = globSync(join(path, "songs/**/meta.json"));
  const songs = files.map((file) => {
    const song = loadJsonFile(file) as Song;
    const descPath = join(dirname(file), "description.md");
    if (existsSync(descPath)) {
      song.description = readFileSync(descPath, "utf8").trim();
    }
    return song;
  });

  console.log(`Loaded ${songs.length} songs.`);
  return songs;
}

function loadAlbums(path: string): Array<AlbumDefinition> {
  const albums = loadJsonFilesFromDir(join(path, "albums")) as Array<AlbumDefinition>;
  console.log(`Loaded ${albums.length} albums`);
  return albums;
}

function parseLyricsFromMarkdown(path: string): Lyrics {
  const lyricsSchema = z.object({
    songId: z.string().min(1).optional(),
    language: z.string().min(1).optional(),
    translator: z.string().optional(),
  });

  const raw = readFileSync(path, "utf8");
  const { data, content } = matter(raw);
  const schema = lyricsSchema.parse(data);

  const songId = schema.songId ?? basename(dirname(dirname(path)));
  const language = schema.language ?? basename(path, ".md");

  const lines = content
    .trim()
    .split("\n")
    .map((line) => line.trim());

  return {
    songId,
    language: language as LanguageCode,
    translator: schema.translator ?? null,
    lines,
  };
}

function loadLyrics(path: string): Array<Lyrics> {
  const files = globSync(join(path, "songs/**/lyrics/**/*.md"));

  const lyrics = files.map((file) => {
    const songId = basename(dirname(dirname(file)));
    const lyric = parseLyricsFromMarkdown(file);

    if (lyric.songId !== songId) {
      throw new Error(
        `Lyrics songId mismatch: path=${songId}, frontmatter=${lyric.songId}`,
      );
    }

    return lyric;
  });

  console.log(`Loaded ${lyrics.length} lyrics.`);
  return lyrics;
}

const CDN_URL = (process.env.NEXT_PUBLIC_CDN_URL ?? "").replace(/\/$/, "");

function resolveCoverArt(path: string | null | undefined): string {
  if (!path) {
    return "";
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (!CDN_URL) {
    return normalizedPath;
  }
  return `${CDN_URL}${normalizedPath}.webp`;
}

function normalizeDescription(
  description: string | Array<string | Array<string>> | null | undefined,
): string {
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

function normalizeCredits(credits: SongSeedInput["credits"]): Credits | "" {
  if (!credits) {
    return "";
  }
  const normalized = Array.isArray(credits) ? { credits } : credits;
  return assertCredits(normalized as Prisma.JsonValue);
}

export function normalizeSongs(songs: Array<Song>): Array<SongSeedInput> {
  return serializeSongSeed(songs).map((song) => ({
    ...song,
    coverArt: resolveCoverArt(song.coverArt),
    description: normalizeDescription(song.description),
    credits: normalizeCredits(song.credits),
  }));
}

async function clearDatabase() {
  console.log("🧹 Clearing database...");

  await prisma.$transaction([
    prisma.albumTrack.deleteMany(),
    prisma.lyrics.deleteMany(),
    prisma.song.deleteMany(),
    prisma.album.deleteMany(),
  ]);
}

async function seedSongs(songs: Array<SongSeedInput>) {
  await prisma.song.createMany({ data: songs });
  console.log(`✅ Seeded ${songs.length} songs.`);
}

async function seedAlbums(albums: Array<AlbumDefinition>, seededSongIds: Set<string>) {
  for (const album of albums) {
    const { tracks, ...data } = album;

    await prisma.album.create({
      data: {
        ...data,
        type: data.type as AlbumType,
        releaseDate: new Date(data.releaseDate),
        coverArt: resolveCoverArt(data.coverArt),
        credits: album.credits ? assertCredits(album.credits) : "",
        externalLinks: album.externalLinks ?? [],
      },
    });

    const validTracks = tracks.filter((t) => seededSongIds.has(t.songId));

    if (validTracks.length > 0) {
      await prisma.albumTrack.createMany({
        data: validTracks.map((t) => ({
          albumId: data.id,
          songId: t.songId,
          trackNumber: t.trackNumber,
        })),
      });
    }

    console.log(
      `✅ Seeded album "${data.titleEnglish}" (${validTracks.length}/${tracks.length} tracks).`,
    );
  }
}

async function seedLyrics(lyrics: Array<Lyrics>, seededSongIds: Set<string>) {
  const validLyrics = lyrics.filter((l) => seededSongIds.has(l.songId));

  if (validLyrics.length > 0) {
    await prisma.lyrics.createMany({
      data: validLyrics.map((l) => ({
        songId: l.songId,
        language: l.language,
        translator: l.translator,
        lines: l.lines,
      })),
    });
  }

  console.log(`✅ Seeded ${validLyrics.length}/${lyrics.length} lyrics.`);
}

async function main() {
  await prisma.$connect();

  try {
    await clearDatabase();

    const path = process.env.CONTENT_DIR ?? join(import.meta.dirname, "../../../content");

    const songs = normalizeSongs(loadSongs(path));
    const seededSongIds = new Set(songs.map((s) => s.id));

    await seedSongs(songs);
    await seedAlbums(loadAlbums(path), seededSongIds);
    await seedLyrics(loadLyrics(path), seededSongIds);

    console.log("\n🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("\n❌ Database seeding failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
