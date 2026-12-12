import type { Credits } from "@/shared/schemas/credits";
import type { ExternalLinks } from "@/shared/schemas/externalLinks";

export interface Song {
  id: string;
  title: {
    english: string;
    japanese: string;
  };
  length: string;
  releaseDate: string;
  description?: string | undefined;
  descriptionHtml?: string | undefined;
  nicoId?: string | null | undefined;
  youtubeId?: string | null | undefined;
  coverArt: string;
  themeColor?: string | undefined;
  credits?: Credits | null | undefined;
  externalLinks?: ExternalLinks | undefined;
  albumTrack?: {
    trackNumber: number;
    album: {
      id: string;
      title: {
        english: string;
        japanese: string;
      };
    };
  };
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

export type SongSortOption = "az" | "za" | "newest" | "oldest";
