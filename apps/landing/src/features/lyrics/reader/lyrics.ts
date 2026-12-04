import { SEO_BASE_URL, songPath } from "@/shared/lib/seo";

const LANGUAGE_TAGS = new Map([["romaji", "ja-Latn"]]);

export function lyricsLangTag(code: string): string {
  return LANGUAGE_TAGS.get(code) ?? code;
}

export function lyricsAlternates(songId: string, languages: Array<string>) {
  return languages.map((language) => ({
    hreflang: lyricsLangTag(language),
    href: `${SEO_BASE_URL}${songPath(songId, language)}`,
  }));
}

export function lyricsStanzas(lines: Array<string>): Array<string> {
  return lines
    .join("\n")
    .split(/\n{2,}/)
    .map((stanza) => stanza.trim().replaceAll("\n", "\n\n"))
    .filter(Boolean);
}
