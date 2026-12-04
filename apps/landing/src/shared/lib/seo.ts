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
  description?: string;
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
  image?: string;
  imageAlt?: string;
  ogTitle?: string;
  type?: "website" | "article" | "music.song";
  jsonLd?: JsonLd;
  alternates?: Array<{ hreflang: string; href: string }>;
  noindex?: boolean;
}

export function songTitle({ title }: SongNames): string {
  return title.japanese ? `${title.english} (${title.japanese})` : title.english;
}

export function pageTitle(title: string): string {
  return title ? `${title} - ${SITE_NAME}` : DEFAULT_TITLE;
}

export function songPageTitle(song: SongNames): string {
  const full = pageTitle(`${songTitle(song)} Lyrics`);
  if (full.length <= MAX_TITLE) {
    return full;
  }
  const { english } = song.title;
  const room = MAX_TITLE - pageTitle(" Lyrics").length;
  if (english.length <= room) {
    return pageTitle(`${english} Lyrics`);
  }
  const cut = cutAtWord(english, room, 1).replace(/[\p{P}\s]+$/u, "");
  return pageTitle(`${cut} Lyrics`);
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

export function songDescription({
  title,
  releaseDate,
  description,
}: SongSummary): string {
  const released = `Released ${releaseMonth.format(new Date(releaseDate))}.`;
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
