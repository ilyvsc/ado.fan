import { t } from "@/i18n";

export const SEO_BASE_URL = "https://ado.fan";
export const SITE_NAME = "ado.fan";

const DEFAULT_TITLE = "ado.fan - A Fan Tribute to Ado";
const MAX_TITLE = 65;
const MIN_DESCRIPTION = 70;
const MAX_DESCRIPTION = 160;
const CREDITS_SENTENCE = "Includes credits and links when available.";

const releaseMonth = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

interface SongNames {
  title: { english: string; japanese: string };
}

interface SongSummary extends SongNames {
  releaseDate: string;
  description?: string | undefined;
}

type JsonValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<JsonValue>
  | { [key: string]: JsonValue };

export interface JsonLd {
  [key: string]: JsonValue;
}

export interface HeadMeta {
  title: string;
  description: string;
  path: string;
  image?: string | undefined;
  imageAlt?: string | undefined;
  ogTitle?: string;
  type?: "website" | "article" | "music.song";
  jsonLd?: JsonLd;
  alternates?: Array<{ hreflang: string; href: string }> | undefined;
  noindex?: boolean;
}

export function songTitle({ title }: SongNames): string {
  return title.japanese ? `${title.english} (${title.japanese})` : title.english;
}

export function pageTitle(title: string): string {
  return title ? `${title} - ${SITE_NAME}` : DEFAULT_TITLE;
}

export function songPath(songId: string, language?: string): string {
  return language ? `/search/${songId}/${language}` : `/search/${songId}`;
}

export function songPageTitle(song: SongNames, qualifier?: string): string {
  const suffix = qualifier ? ` Lyrics (${qualifier})` : " Lyrics";
  const full = pageTitle(`${songTitle(song)}${suffix}`);
  if (full.length <= MAX_TITLE) {
    return full;
  }
  const { english } = song.title;
  const room = MAX_TITLE - pageTitle(suffix).length;
  if (english.length <= room) {
    return pageTitle(`${english}${suffix}`);
  }
  const cut = cutAtWord(english, room, 1).replace(/[\p{P}\s]+$/u, "");
  return pageTitle(`${cut}${suffix}`);
}

function cutAtWord(text: string, max = MAX_DESCRIPTION, min = MIN_DESCRIPTION): string {
  if (text.length <= max) {
    return text;
  }
  const head = text.slice(0, max + 1);
  const end = head.lastIndexOf(" ");
  return (end >= min ? head.slice(0, end) : head.slice(0, max)).trimEnd();
}

function extend(text: string, extras: Array<string>): string {
  let result = text;
  for (const extra of extras) {
    if (result.length >= MIN_DESCRIPTION) {
      break;
    }
    const next = `${result} ${extra}`;
    if (next.length <= MAX_DESCRIPTION) {
      result = next;
    }
  }
  return result;
}

function releasedSentence(releaseDate: string): string {
  return `Released ${releaseMonth.format(new Date(releaseDate))}.`;
}

export function lyricsPageDescription(
  { title, releaseDate }: SongSummary,
  language: string,
): string {
  const lead = t("lyricsPageDescription")
    .replace("{language}", () => language)
    .replace("{title}", () => title.english);
  return cutAtWord(
    extend(lead, [releasedSentence(releaseDate), t("lyricsPageDescriptionMore")]),
  );
}

export function songDescription({
  title,
  releaseDate,
  description,
}: SongSummary): string {
  const released = releasedSentence(releaseDate);
  const read = `Read ${title.english} lyrics by Ado in Japanese, English, and romaji.`;
  const fallback = cutAtWord(extend(`${read} ${released}`, [CREDITS_SENTENCE]));

  const paragraph = description
    ?.trim()
    .split(/\n\s*\n/)[0]
    ?.replaceAll(/\s+/g, " ");
  if (!paragraph) {
    return fallback;
  }

  const fitted = cutAtWord(extend(paragraph, [released, read]));
  return fitted.length >= MIN_DESCRIPTION ? fitted : fallback;
}

export function jsonLdScript(value: JsonLd): string {
  return JSON.stringify(value).replaceAll("<", String.raw`\u003c`);
}
