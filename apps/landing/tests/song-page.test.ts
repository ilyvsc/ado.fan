import { expect, test } from "bun:test";

import type { Song } from "../src/types/song";

import { featuredNames } from "../src/features/lyrics/reader/credits";
import { songHead } from "../src/features/lyrics/reader/head";
import {
  labelLang,
  linedPairs,
  lyricsAlternates,
  lyricsLangTag,
  lyricsStanzas,
  tabKeyTarget,
} from "../src/features/lyrics/reader/lyrics";
import { videoEmbed } from "../src/shared/lib/video";

function song(extra: Partial<Song> = {}): Song {
  return {
    id: "usseewa",
    title: { english: "Usseewa", japanese: "うっせぇわ" },
    length: "3:18",
    releaseDate: "2020-10-23",
    coverArt: "https://r2.ado.fan/songs/usseewa.webp",
    youtubeId: "Qp3b-RXtz4w",
    nicoId: "sm37761910",
    ...extra,
  };
}

const languages = ["en", "ja", "romaji"];

const languagePage = (target: Song, language: string) =>
  songHead(target, [target], { language, siblings: languages });

test("romaji is tagged as latin script japanese, other codes keep their name", () => {
  expect(["ja", "en", "romaji", "fr"].map(lyricsLangTag)).toEqual([
    "ja",
    "en",
    "ja-Latn",
    "fr",
  ]);
});

test("alternates name every sibling page by its language tag", () => {
  expect(lyricsAlternates("usseewa", languages)).toEqual([
    { hreflang: "en", href: "https://ado.fan/search/usseewa/en" },
    { hreflang: "ja", href: "https://ado.fan/search/usseewa/ja" },
    { hreflang: "ja-Latn", href: "https://ado.fan/search/usseewa/romaji" },
  ]);
});

test("stanzas split on blank lines and keep today's spacing between lines", () => {
  expect(lyricsStanzas(["[Intro]", "one", "", "", "[Verse]", "two"])).toEqual([
    "[Intro]\n\none",
    "[Verse]\n\ntwo",
  ]);
  expect(lyricsStanzas([])).toEqual([]);
});

test("featured names come from featuring credits, romanized and unique", () => {
  expect(
    featuredNames({
      credits: [
        { role: "Featuring", entities: [{ name: "初音", romanizedName: "Hatsune" }] },
        { role: "feat. vocals", entities: [{ name: "初音", romanizedName: "Hatsune" }] },
        { role: "Lyrics", entities: [{ name: "syudou" }] },
        { role: "feat", entities: [{ name: "Vaundy" }] },
      ],
    }),
  ).toBe("Hatsune, Vaundy");
  expect(featuredNames({ credits: [] })).toBeUndefined();
  expect(featuredNames(undefined)).toBeUndefined();
});

test("video embeds are privacy hosts with a watch page", () => {
  expect(videoEmbed("youtube", "abc")).toEqual({
    src: "https://www.youtube-nocookie.com/embed/abc?enablejsapi=1&rel=0&playlist=abc",
    watchUrl: "https://www.youtube.com/watch?v=abc",
    allow:
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
  });
  expect(videoEmbed("nico", "sm1")).toEqual({
    src: "https://embed.nicovideo.jp/watch/sm1?autoplay=0",
    watchUrl: "https://www.nicovideo.jp/watch/sm1",
    allow: "encrypted-media",
  });
});

test("the song head carries today's metadata", () => {
  const head = songHead(song(), [song()]);
  expect(head.title).toBe("Usseewa (うっせぇわ) Lyrics - ado.fan");
  expect(head.path).toBe("/search/usseewa");
  expect(head.ogTitle).toBe("Usseewa (うっせぇわ) - ado.fan");
  expect(head.type).toBe("music.song");
  expect(head.image).toBe("https://r2.ado.fan/songs/usseewa.webp");
  expect(head.imageAlt).toBe("Usseewa cover art");
  expect(head.alternates).toBeUndefined();
  expect(head.jsonLd).toEqual({
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    "@id": "https://ado.fan/search/usseewa",
    name: "Usseewa",
    alternateName: "うっせぇわ",
    byArtist: { "@type": "Person", "@id": "https://ado.fan/#person", name: "Ado" },
    duration: "PT3M18S",
    datePublished: "2020-10-23",
    image: "https://r2.ado.fan/songs/usseewa.webp",
    url: "https://ado.fan/search/usseewa",
    sameAs: [
      "https://www.youtube.com/watch?v=Qp3b-RXtz4w",
      "https://www.nicovideo.jp/watch/sm37761910",
    ],
    description: head.description,
  });
});

test("a sparse song has no image, alternate name, links or duration", () => {
  const sparse = song({
    title: { english: "Zero", japanese: "" },
    coverArt: "",
    length: "",
    youtubeId: undefined,
    nicoId: undefined,
  });
  const head = songHead(sparse, [sparse]);
  expect(head.image).toBeUndefined();
  expect(head.imageAlt).toBeUndefined();
  for (const key of ["alternateName", "image", "sameAs", "duration"]) {
    expect(head.jsonLd?.[key]).toBeUndefined();
  }
});

test("markdown never reaches the meta description or the json-ld", () => {
  const written = song({
    description:
      "A **loud** song about [pressure](https://ado.fan) that made Ado famous all across Japan in 2020.\n\n- and more",
  });
  const head = songHead(written, [written]);
  const first =
    "A loud song about pressure that made Ado famous all across Japan in 2020.";
  expect(head.description).toBe(first);
  expect(head.jsonLd).toMatchObject({ description: `${first}\n\nand more` });
});

test("each language page has its own title, description and canonical", () => {
  const heads = languages.map((language) => languagePage(song(), language));
  expect(heads.map((head) => head.title)).toEqual([
    "Usseewa (うっせぇわ) Lyrics (English) - ado.fan",
    "Usseewa (うっせぇわ) Lyrics (日本語) - ado.fan",
    "Usseewa (うっせぇわ) Lyrics (Romaji) - ado.fan",
  ]);
  expect(heads.map((head) => head.path)).toEqual([
    "/search/usseewa/en",
    "/search/usseewa/ja",
    "/search/usseewa/romaji",
  ]);
  expect(new Set(heads.map((head) => head.description)).size).toBe(3);
  for (const head of heads) {
    expect(head.alternates).toEqual(lyricsAlternates("usseewa", languages));
  }
});

test("language page titles and descriptions stay within bounds", () => {
  for (const english of ["0", "Sakura Biyori and Time Machine ".repeat(8).trim()]) {
    const target = song({ title: { english, japanese: "桜日和とタイムマシン" } });
    const heads = languages.map((language) => languagePage(target, language));
    for (const head of heads) {
      expect(head.title.length).toBeLessThanOrEqual(65);
      expect(head.title).toContain(" Lyrics (");
      expect(head.description.length).toBeGreaterThanOrEqual(70);
      expect(head.description.length).toBeLessThanOrEqual(160);
    }
    expect(new Set(heads.map((head) => head.description)).size).toBe(3);
  }
});

test("a long title drops the japanese part before the language name", () => {
  const target = song({
    title: {
      english: "Sakura Biyori and Time Machine",
      japanese: "桜日和とタイムマシン",
    },
  });
  expect(languagePage(target, "romaji").title).toBe(
    "Sakura Biyori and Time Machine Lyrics (Romaji) - ado.fan",
  );
});

test("songs sharing a title are told apart by release year", () => {
  const first = song({ id: "kimi", releaseDate: "2017-01-10" });
  const second = song({ id: "kimi-2021", releaseDate: "2021-01-10" });
  const all = [first, second];
  expect(songHead(first, all).title).toBe("Usseewa (うっせぇわ) Lyrics (2017) - ado.fan");
  expect(songHead(second, all).title).toBe(
    "Usseewa (うっせぇわ) Lyrics (2021) - ado.fan",
  );
  expect(songHead(second, all, { language: "en", siblings: ["en"] }).title).toBe(
    "Usseewa (うっせぇわ) Lyrics (English, 2021) - ado.fan",
  );
});

test("lined pairs zip by line and drop rows that are blank on both sides", () => {
  expect(linedPairs(["a", "", "c"], ["x", "", ""])).toEqual([
    { index: 0, left: "a", right: "x" },
    { index: 2, left: "c", right: "" },
  ]);
  expect(linedPairs(["a"], ["x", "y"])).toEqual([
    { index: 0, left: "a", right: "x" },
    { index: 1, left: "", right: "y" },
  ]);
});

test("lined pairs need both sides", () => {
  expect(linedPairs([], ["x"])).toEqual([]);
  expect(linedPairs(["a"], [])).toEqual([]);
});

test("arrow, home and end keys move between tabs and wrap", () => {
  expect(
    ["ArrowRight", "ArrowLeft", "Home", "End", "Enter"].map((key) =>
      tabKeyTarget(key, 2, 3),
    ),
  ).toEqual([0, 1, 0, 2, undefined]);
  expect(tabKeyTarget("ArrowLeft", 0, 3)).toBe(2);
});

test("labels are tagged japanese only for the japanese label", () => {
  expect(["ja", "en", "romaji"].map(labelLang)).toEqual(["ja", "en", "en"]);
});
