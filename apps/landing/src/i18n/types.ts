export type UiLocale = "en";

export type LyricsLanguage = string;

const lyricsLanguageLabels = new Map<LyricsLanguage, string>([
  ["en", "English"],
  ["ja", "日本語"],
  ["romaji", "Romaji"],
]);

export function lyricsLanguageLabel(code: LyricsLanguage): string {
  return lyricsLanguageLabels.get(code) ?? code;
}
