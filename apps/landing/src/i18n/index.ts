import type { LyricsLanguage } from "./types";

import { en } from "./ui/en";

export type { LyricsLanguage, UiLocale } from "./types";
export { en };

const pluralRules = new Intl.PluralRules("en");

export function t(key: keyof typeof en): string {
  return en[key];
}

export function plural(count: number, forms: { one: string; other: string }): string {
  return pluralRules.select(count) === "one" ? forms.one : forms.other;
}

const lyricsLanguageKeys = new Map<LyricsLanguage, keyof typeof en>([
  ["en", "languageEnglish"],
  ["ja", "languageJapanese"],
  ["romaji", "languageRomaji"],
]);

export function lyricsLanguageLabel(code: LyricsLanguage): string {
  const key = lyricsLanguageKeys.get(code);
  return key ? t(key) : code;
}
