import { expect, test } from "bun:test";

import type { Song } from "../src/types/song";

import { buildSitemapXml, durationToSeconds } from "../src/shared/lib/sitemap";

function song(
  id: string,
  { english, ...over }: Partial<Song> & { english?: string },
): Song {
  return {
    id,
    title: { english: english ?? id, japanese: "" },
    length: "3:00",
    releaseDate: "2021-08-13",
    coverArt: "",
    youtubeId: english ? "yt-titled" : undefined,
    ...over,
  };
}

function build(...songs: Array<Song>): string {
  return buildSitemapXml({ songs, lyricsPages: [], now: new Date("2026-12-02") });
}

const songs = [
  song("usseewa", { youtubeId: "yt1", nicoId: "sm1" }),
  song("zero", {}),
  song("a-and-b", { english: "A & B" }),
];
const xml = buildSitemapXml({
  songs,
  lyricsPages: [{ songId: "usseewa", language: "ja" }],
  now: new Date("2026-12-02"),
});
const block = (id: string) =>
  xml.split("<url>").find((b) => b.includes(`/search/${id}<`)) ?? "";

test("durationToSeconds", () => {
  expect(durationToSeconds("4:54")).toBe(294);
  expect(durationToSeconds("1:02:03")).toBe(3723);
});
test("song with both ids gets two video entries", () => {
  expect(block("usseewa").match(/<video:video>/g)?.length).toBe(2);
});
test("song with neither id has no video entries", () => {
  expect(block("zero")).not.toContain("<video:video>");
});
test("urls use /search and never /lyrics", () => {
  expect(xml).toContain("<loc>https://ado.fan/search/usseewa</loc>");
  expect(xml).not.toContain("/lyrics/");
});
test("special characters in titles are escaped", () => {
  expect(block("a-and-b")).toContain("A &amp; B");
});
test("per-language pages are listed", () => {
  expect(xml).toContain("<loc>https://ado.fan/search/usseewa/ja</loc>");
});

test("a song entry carries today's fields in order", () => {
  const entry = build(
    song("zero", { youtubeId: "yt", coverArt: "https://r2.ado.fan/songs/zero.webp" }),
  );
  expect(entry).toContain(`<url>
<loc>https://ado.fan/search/zero</loc>
<image:image>
<image:loc>https://r2.ado.fan/songs/zero.webp</image:loc>
</image:image>
<video:video>
<video:title>zero - Ado</video:title>
<video:thumbnail_loc>https://img.youtube.com/vi/yt/maxresdefault.jpg</video:thumbnail_loc>
<video:description>Read zero lyrics by Ado in Japanese, English, and romaji. Released August 2021.</video:description>
<video:content_loc>https://youtu.be/yt</video:content_loc>
<video:player_loc>https://www.youtube-nocookie.com/embed/yt</video:player_loc>
<video:duration>180</video:duration>
<video:publication_date>2021-08-13T00:00:00.000Z</video:publication_date>
<video:family_friendly>yes</video:family_friendly>
<video:requires_subscription>no</video:requires_subscription>
<video:live>no</video:live>
</video:video>
<lastmod>2021-08-13T00:00:00.000Z</lastmod>
<changefreq>monthly</changefreq>
<priority>0.7</priority>
</url>`);
});

test("the nico thumbnail is the cover when there is one", () => {
  const entry = build(song("a", { youtubeId: "yt", nicoId: "sm", coverArt: "songs/a" }));
  expect(entry).toContain(
    "<video:thumbnail_loc>https://r2.ado.fan/songs/a.webp</video:thumbnail_loc>",
  );
});

test("a nico video with no possible thumbnail is omitted", () => {
  expect(build(song("a", { nicoId: "sm" }))).not.toContain("<video:video>");
});

test("an unknown length omits the duration", () => {
  const entry = build(song("a", { youtubeId: "yt", length: "" }));
  expect(entry).toContain("<video:video>");
  expect(entry).not.toContain("<video:duration>");
});

test("every XML special character is escaped", () => {
  const entry = build(song("a", { english: `<Tom's "A" & B>` }));
  expect(entry).toContain(
    "<video:title>&lt;Tom&apos;s &quot;A&quot; &amp; B&gt; - Ado</video:title>",
  );
});

test("characters XML 1.0 forbids are stripped", () => {
  const forbidden = "\u0000\u0008\u000B\u000C\u000E\u001F\uFFFE\uFFFF";
  const entry = build(song("a", { english: `a${forbidden}b\tc\nd` }));
  expect(entry).toContain("<video:title>ab\tc\nd - Ado</video:title>");
});
