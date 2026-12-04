import type { LyricsLanguage as LanguageCode } from "@/i18n/types";

export { lyricsLanguageLabel as getLanguageLabel } from "@/i18n/types";

export interface Lyrics {
  songId: string;
  language: LanguageCode;
  translator: string | null;
  lines: Array<string>;
}

export interface LyricsEntry {
  language: string;
  translator: string | null;
  lines: Array<string>;
}

export interface LyricsLanguage {
  code: LanguageCode;
  label: string;
  lines: Array<string>;
}
