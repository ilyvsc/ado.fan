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

export function labelLang(code: string): "ja" | "en" {
  return code === "ja" ? "ja" : "en";
}

export function linedPairs(left: Array<string>, right: Array<string>) {
  if (left.length === 0 || right.length === 0) {
    return [];
  }
  return Array.from({ length: Math.max(left.length, right.length) }, (_, index) => ({
    index,
    left: left[index] ?? "",
    right: right[index] ?? "",
  })).filter((pair) => pair.left || pair.right);
}

export function tabKeyTarget(
  key: string,
  index: number,
  count: number,
): number | undefined {
  const targets = new Map([
    ["ArrowRight", (index + 1) % count],
    ["ArrowLeft", (index - 1 + count) % count],
    ["Home", 0],
    ["End", count - 1],
  ]);
  return targets.get(key);
}

export const lyricsClasses = {
  columns: "flex flex-col gap-10 pb-20 sm:grid sm:grid-cols-2 sm:gap-8",
  single: "mx-auto max-w-3xl text-center",
  column:
    "border-(--theme-surface)/40 not-last:border-b not-last:pb-8 sm:not-last:border-b-0 sm:not-last:pb-0 sm:odd:not-last:border-r sm:odd:pr-6 sm:even:px-2",
  chip: "inline-flex items-center gap-2 rounded-full bg-(--theme-surface) px-4 py-1.5 text-xs font-bold tracking-widest text-(--theme-contrast) uppercase shadow-sm ring-1 ring-(--theme-surface)/40",
  text: "text-lg text-foreground",
  stanza: "my-2 leading-loose whitespace-pre-wrap",
  header:
    "mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-foreground/20 pb-6",
  heading: "text-2xl font-bold tracking-tight text-foreground sm:text-3xl",
};
