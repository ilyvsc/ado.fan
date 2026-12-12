import type { ExternalLinks } from "@/schemas/externalLinks";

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

export type AlbumMinimal = Omit<Album, "tracks">;
