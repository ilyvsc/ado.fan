import type { HeadMeta, JsonLd } from "@/shared/lib/seo";
import type { Song } from "@/types/song";

import { lyricsLanguageLabel, t } from "@/i18n";
import { markdownToPlain } from "@/shared/lib/markdown";
import {
  lyricsPageDescription,
  pageTitle,
  SEO_BASE_URL,
  songDescription,
  songPageTitle,
  songPath,
  songTitle,
} from "@/shared/lib/seo";
import { videoEmbed } from "@/shared/lib/video";

import { lyricsAlternates } from "./lyrics";

function isoDuration(length: string): string | undefined {
  if (!length) {
    return undefined;
  }
  const [minutes = 0, seconds = 0] = length.split(":").map(Number);
  return `PT${minutes}M${seconds}S`;
}

function songJsonLd(song: Song, description: string): JsonLd {
  const url = `${SEO_BASE_URL}${songPath(song.id)}`;
  const sameAs = [
    ...(song.youtubeId ? [videoEmbed("youtube", song.youtubeId).watchUrl] : []),
    ...(song.nicoId ? [videoEmbed("nico", song.nicoId).watchUrl] : []),
  ];
  return {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    "@id": url,
    name: song.title.english,
    alternateName: song.title.japanese || undefined,
    byArtist: {
      "@type": "Person",
      "@id": `${SEO_BASE_URL}/#person`,
      name: t("songArtist"),
    },
    duration: isoDuration(song.length),
    datePublished: song.releaseDate,
    image: song.coverArt || undefined,
    url,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    description,
  };
}

function sharedTitleYear(song: Song, songs: Array<Song>): string | undefined {
  const title = songPageTitle(song);
  const shared = songs.some(
    (other) => other.id !== song.id && songPageTitle(other) === title,
  );
  return shared ? song.releaseDate.slice(0, 4) : undefined;
}

export function songHead(
  song: Song,
  songs: Array<Song>,
  lyrics?: { language: string; siblings: Array<string> },
): HeadMeta {
  const plain = markdownToPlain(song.description ?? "");
  const summary = songDescription({ ...song, description: plain });
  const language = lyrics && lyricsLanguageLabel(lyrics.language);
  const qualifier = [language, sharedTitleYear(song, songs)].filter(Boolean).join(", ");
  return {
    title: songPageTitle(song, qualifier),
    description: language ? lyricsPageDescription(song, language) : summary,
    path: songPath(song.id, lyrics?.language),
    ogTitle: pageTitle(songTitle(song)),
    type: "music.song",
    image: song.coverArt || undefined,
    imageAlt: song.coverArt
      ? t("coverArtAlt").replace("{name}", () => song.title.english)
      : undefined,
    jsonLd: songJsonLd(song, plain || summary),
    alternates: lyrics && lyricsAlternates(song.id, lyrics.siblings),
  };
}
