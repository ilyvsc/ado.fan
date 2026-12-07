import type { Prisma } from "@/prisma/client";
import type { Song, SongListItem } from "@/types/song";

import { parseCredits } from "@/schemas/credits";
import { parseExternalLinks } from "@/schemas/externalLinks";

import type { songListPrismaSelect, songPrismaSelect } from "../select/song";

export function serializeSongListItem(
  song: Prisma.SongGetPayload<{ select: typeof songListPrismaSelect }>,
): SongListItem {
  return {
    id: song.id,
    title: {
      english: song.titleEnglish,
      japanese: song.titleJapanese ?? "",
    },
    length: song.length,
    releaseDate: song.releaseDate.toISOString().slice(0, 10),
    coverArt: song.coverArt ?? "",
    themeColor: song.themeColor ?? undefined,
  };
}

export function serializeSong(
  song: Prisma.SongGetPayload<{ select: typeof songPrismaSelect }>,
): Song {
  return {
    id: song.id,
    title: {
      english: song.titleEnglish,
      japanese: song.titleJapanese ?? "",
    },
    length: song.length,
    releaseDate: song.releaseDate.toISOString().slice(0, 10),
    description: song.description ?? undefined,
    nicoId: song.nicoId,
    youtubeId: song.youtubeId,
    coverArt: song.coverArt ?? "",
    themeColor: song.themeColor ?? undefined,
    credits: parseCredits(song.credits),
    externalLinks: parseExternalLinks(song.externalLinks),
    albumTrack: undefined,
  };
}
