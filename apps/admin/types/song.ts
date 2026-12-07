import type { SongCreateInput } from "@/prisma/generated/models";
import type { Credits } from "@/schemas/credits";
import type { ExternalLinks } from "@/schemas/externalLinks";

export interface Song {
  id: string;
  title: {
    english: string;
    japanese: string;
  };
  length: string;
  releaseDate: string;
  description?: string | undefined;
  nicoId?: string | null;
  youtubeId?: string | null;
  coverArt: string;
  themeColor?: string | undefined;
  credits?: Credits | null;
  externalLinks?: ExternalLinks;
  albumTrack?:
    | {
        trackNumber: number;
        album: {
          id: string;
          title: {
            english: string;
            japanese: string;
          };
        };
      }
    | undefined;
}

export interface SongListItem {
  id: string;
  title: {
    english: string;
    japanese: string;
  };
  length: string;
  releaseDate: string;
  coverArt: string;
  themeColor?: string | undefined;
}

export type SongSeedInput = SongCreateInput;

export type SongSortOption = "az" | "za" | "newest" | "oldest";
