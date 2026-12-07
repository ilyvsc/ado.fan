"use server";

import type { SongFormValues } from "@/admin/schemas/songs";
import type { Prisma } from "@/prisma/client";

import { requireResource } from "@/admin/auth/guard";
import { invalidateContentTag } from "@/admin/lib/cache";
import { recordChange } from "@/db/queries/admin/changes";
import {
  dbCreateSong,
  dbDeleteLyrics,
  dbDeleteSong,
  dbDuplicateSong,
  dbGetSong,
  dbGetSongLyrics,
  dbListSongs,
  dbUpdateSong,
  dbUpsertLyrics,
} from "@/db/queries/admin/songs";
import { getAlbumsBySongId } from "@/db/queries/album";
import { assertCredits, parseCredits } from "@/schemas/credits";
import { toExternalLinksColumn } from "@/schemas/externalLinks";

import type { ListFilter } from "../types/filters";

import { isNumericFilterValue } from "../forms/validation";

function buildFilterWhere(filters?: Array<ListFilter>): Prisma.SongWhereInput {
  if (!filters?.length) {
    return {};
  }
  const conditions: Array<Prisma.SongWhereInput> = [];

  for (const f of filters) {
    switch (f.field) {
      case "releaseDate":
        if (f.operator === "gte") {
          const v = isNumericFilterValue(f.value)
            ? new Date(`${f.value}-01-01`)
            : new Date(String(f.value));
          conditions.push({ releaseDate: { gte: v } });
        }
        if (f.operator === "lte") {
          const v = isNumericFilterValue(f.value)
            ? new Date(`${f.value}-12-31`)
            : new Date(String(f.value));
          conditions.push({ releaseDate: { lte: v } });
        }
        break;
      case "hasLyrics":
        if (f.value === true) {
          conditions.push({ lyrics: { some: {} } });
        }
        if (f.value === false) {
          conditions.push({ lyrics: { none: {} } });
        }
        break;
      case "hasAlbums":
        if (f.value === true) {
          conditions.push({ albumTracks: { some: {} } });
        }
        if (f.value === false) {
          conditions.push({ albumTracks: { none: {} } });
        }
        break;
      case "hasThemeColor":
        if (f.value === true) {
          conditions.push({ themeColor: { not: null } }, { themeColor: { not: "" } });
        }
        if (f.value === false) {
          conditions.push({ OR: [{ themeColor: null }, { themeColor: "" }] });
        }
        break;
    }
  }

  return conditions.length ? { AND: conditions } : {};
}

export async function adminListSongs({
  page,
  pageSize,
  search,
  filters,
  sorters,
}: {
  page: number;
  pageSize: number;
  search?: string;
  filters?: Array<ListFilter>;
  sorters?: Array<{ field: string; order: "asc" | "desc" }>;
}) {
  await requireResource("songs", "read");
  const searchWhere: Prisma.SongWhereInput = search
    ? {
        OR: [
          { titleEnglish: { contains: search, mode: "insensitive" } },
          { titleJapanese: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};
  const where = { ...searchWhere, ...buildFilterWhere(filters) };
  const orderBy = sorters?.length
    ? sorters.map((s) => ({ [s.field]: s.order }))
    : [{ releaseDate: "desc" as const }];

  const [data, total] = await dbListSongs({
    where,
    orderBy,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    data: data.map((song) => ({
      ...song,
      releaseDate: song.releaseDate.toISOString().slice(0, 10),
    })),
    total,
  };
}

export async function adminGetSong(id: string) {
  await requireResource("songs", "read");
  const song = await dbGetSong(id);
  if (!song) {
    throw new Error(`Song not found: ${id}`);
  }
  return {
    ...song,
    releaseDate: song.releaseDate.toISOString().slice(0, 10),
    credits: parseCredits(song.credits) ?? undefined,
  };
}

export async function adminCreateSong(data: SongFormValues) {
  const user = await requireResource("songs", "write");
  const song = await dbCreateSong(data.id, {
    titleEnglish: data.titleEnglish,
    titleJapanese: data.titleJapanese ?? null,
    length: data.length,
    description: data.description ?? null,
    releaseDate: new Date(data.releaseDate),
    nicoId: data.nicoId ?? null,
    youtubeId: data.youtubeId ?? null,
    coverArt: data.coverArt ?? null,
    themeColor: data.themeColor ?? null,
    credits: data.credits ? assertCredits(data.credits) : undefined,
    externalLinks: toExternalLinksColumn(data.externalLinks),
  });
  await recordChange("song", song.id, user.id);
  invalidateContentTag("songs:list");
  return { ...song, releaseDate: song.releaseDate.toISOString().slice(0, 10) };
}

export async function adminUpdateSong(id: string, data: SongFormValues) {
  const user = await requireResource("songs", "write");
  const song = await dbUpdateSong(id, {
    titleEnglish: data.titleEnglish,
    titleJapanese: data.titleJapanese ?? null,
    length: data.length,
    description: data.description ?? null,
    releaseDate: new Date(data.releaseDate),
    nicoId: data.nicoId ?? null,
    youtubeId: data.youtubeId ?? null,
    coverArt: data.coverArt ?? null,
    themeColor: data.themeColor ?? null,
    credits: data.credits ? assertCredits(data.credits) : undefined,
    externalLinks: toExternalLinksColumn(data.externalLinks),
  });
  await recordChange("song", id, user.id);
  invalidateContentTag(`song:${id}`);
  invalidateContentTag("songs:list");
  return { ...song, releaseDate: song.releaseDate.toISOString().slice(0, 10) };
}

export async function adminGetSongAlbums(id: string) {
  await requireResource("songs", "read");
  return getAlbumsBySongId(id);
}

export async function adminDeleteSong(id: string) {
  await requireResource("songs", "write");
  await dbDeleteSong(id);
  invalidateContentTag(`song:${id}`);
  invalidateContentTag("songs:list");
  invalidateContentTag("albums:list");
  return { id };
}

export async function adminDuplicateSong(id: string) {
  await requireResource("songs", "write");
  const song = await dbDuplicateSong(id);
  invalidateContentTag("songs:list");
  return song;
}

export async function adminGetSongLyrics(songId: string) {
  await requireResource("songs", "read");
  return dbGetSongLyrics(songId);
}

export async function adminUpsertLyrics(
  songId: string,
  language: string,
  lines: Array<string>,
  translator: string | null,
) {
  const user = await requireResource("songs", "write");
  const result = await dbUpsertLyrics(songId, language, lines, translator);
  await recordChange("song", songId, user.id);
  invalidateContentTag(`song:${songId}`);
  return result;
}

export async function adminDeleteLyrics(songId: string, language: string) {
  await requireResource("songs", "write");
  await dbDeleteLyrics(songId, language);
  invalidateContentTag(`song:${songId}`);
}
