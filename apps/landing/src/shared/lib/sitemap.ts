import type { Song } from "@/types/song";

import { assetUrl } from "./assets";
import { markdownToPlain } from "./markdown";
import { SEO_BASE_URL, songDescription, songPath, songTitle } from "./seo";

const NAMESPACES = [
  'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
  'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"',
  'xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"',
].join(" ");
const XML_FORBIDDEN = /[^\t\n\r\u0020-\uFFFD\u{10000}-\u{10FFFF}]/gu;

interface SitemapPage {
  path: string;
  lastModified: Date;
  changeFrequency: "weekly" | "monthly";
  priority: number;
  media?: Array<string>;
}

export function durationToSeconds(duration: string): number {
  return duration.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

function escapeXml(text: string): string {
  return text
    .replaceAll(XML_FORBIDDEN, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function tag(name: string, value: string | number): string {
  return `<${name}>${escapeXml(String(value))}</${name}>`;
}

function block(name: string, children: Array<string>): string {
  return [`<${name}>`, ...children, `</${name}>`].join("\n");
}

function urlBlock({
  path,
  lastModified,
  changeFrequency,
  priority,
  media = [],
}: SitemapPage): string {
  return block("url", [
    tag("loc", `${SEO_BASE_URL}${path}`),
    ...media,
    tag("lastmod", lastModified.toISOString()),
    tag("changefreq", changeFrequency),
    tag("priority", priority),
  ]);
}

function videoBlocks(song: Song, cover: string): Array<string> {
  const { youtubeId, nicoId } = song;
  const youtubeThumbnail = youtubeId
    ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
    : "";
  const nicoThumbnail = cover || youtubeThumbnail;
  const videos: Array<{ thumbnail: string; content: string; player: string }> = [];
  if (youtubeId) {
    videos.push({
      thumbnail: youtubeThumbnail,
      content: `https://youtu.be/${youtubeId}`,
      player: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
    });
  }
  if (nicoId && nicoThumbnail) {
    videos.push({
      thumbnail: nicoThumbnail,
      content: `https://www.nicovideo.jp/watch/${nicoId}`,
      player: `https://embed.nicovideo.jp/watch/${nicoId}`,
    });
  }

  const title = `${songTitle(song)} - Ado`;
  const description = songDescription({
    ...song,
    description: markdownToPlain(song.description ?? ""),
  });
  const duration = durationToSeconds(song.length);
  return videos.map(({ thumbnail, content, player }) =>
    block("video:video", [
      tag("video:title", title),
      tag("video:thumbnail_loc", thumbnail),
      tag("video:description", description),
      tag("video:content_loc", content),
      tag("video:player_loc", player),
      ...(duration ? [tag("video:duration", duration)] : []),
      tag("video:publication_date", new Date(song.releaseDate).toISOString()),
      tag("video:family_friendly", "yes"),
      tag("video:requires_subscription", "no"),
      tag("video:live", "no"),
    ]),
  );
}

function songPages(song: Song, languages: Array<string>): Array<SitemapPage> {
  const cover = assetUrl(song.coverArt);
  const page: SitemapPage = {
    path: songPath(song.id),
    lastModified: new Date(song.releaseDate),
    changeFrequency: "monthly",
    priority: 0.7,
  };
  const image = cover ? [block("image:image", [tag("image:loc", cover)])] : [];
  return [
    { ...page, media: [...image, ...videoBlocks(song, cover)] },
    ...languages.map((language) => ({ ...page, path: songPath(song.id, language) })),
  ];
}

export function buildSitemapXml({
  songs,
  lyricsPages,
  now,
}: {
  songs: Array<Song>;
  lyricsPages: Array<{ songId: string; language: string }>;
  now: Date;
}): string {
  const pages: Array<SitemapPage> = [
    { path: "/", lastModified: now, changeFrequency: "weekly", priority: 1 },
    { path: "/search", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...songs.flatMap((song) =>
      songPages(
        song,
        lyricsPages
          .filter((page) => page.songId === song.id)
          .map((page) => page.language),
      ),
    ),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset ${NAMESPACES}>`,
    ...pages.map(urlBlock),
    "</urlset>",
    "",
  ].join("\n");
}
