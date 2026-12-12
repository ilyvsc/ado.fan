import type { Prisma } from "@/prisma/client";
import type { Album, AlbumMinimal } from "@/types/album";

import type { albumListPrismaSelect, albumMinimalPrismaSelect } from "../select/album";

import { serializeSongListItem } from "./song";

export function serializeAlbumWithoutLyrics(
  album: Prisma.AlbumGetPayload<{ select: typeof albumListPrismaSelect }>,
): Album {
  return {
    id: album.id,
    title: {
      english: album.titleEnglish,
      japanese: album.titleJapanese ?? "",
    },
    releaseDate: album.releaseDate.toISOString().slice(0, 10),
    type: album.type,
    coverArt: album.coverArt ?? "",
    tracks: album.tracks.map((track) => ({
      song: serializeSongListItem(track.song),
      trackNumber: track.trackNumber,
      isBonusTrack: track.isBonusTrack,
    })),
  };
}

export function serializeAlbumMinimal(
  album: Prisma.AlbumGetPayload<{ select: typeof albumMinimalPrismaSelect }>,
): AlbumMinimal {
  return {
    id: album.id,
    title: {
      english: album.titleEnglish,
      japanese: album.titleJapanese ?? "",
    },
    releaseDate: album.releaseDate.toISOString().slice(0, 10),
    type: album.type,
    coverArt: album.coverArt ?? "",
  };
}
