import type { Credits } from "@/shared/schemas/credits";
import type { ExternalLinks } from "@/shared/schemas/externalLinks";

import type { SongListItem } from "./song";

export interface Album {
  id: string;
  title: {
    english: string;
    japanese: string;
  };
  releaseDate: string;
  type: "single" | "ep" | "album";
  tracks: Array<AlbumTrack>;
  coverArt: string;
  externalLinks?: ExternalLinks;
}

export interface AlbumTrack {
  song: SongListItem;
  trackNumber: number;
  isBonusTrack?: boolean;
}

export interface AlbumDefinition {
  id: string;
  titleEnglish: string;
  titleJapanese: string;
  releaseDate: string;
  type: string;
  coverArt: string;
  tracks: Array<{
    songId: string;
    trackNumber: number;
  }>;
  externalLinks?: ExternalLinks;
  credits?: Credits;
}

export type AlbumMinimal = Omit<Album, "tracks">;
