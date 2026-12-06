import type { LyricsLanguage, Lyrics } from "@/types/lyrics";

import { getLanguageLabel } from "@/types/lyrics";

export function serializeLyricsToLanguages(lyrics: Array<Lyrics>): Array<LyricsLanguage> {
  return lyrics
    .filter((l) => l.lines.length > 0)
    .map((l) => ({
      code: l.language,
      label: getLanguageLabel(l.language),
      lines: l.lines,
    }));
}
