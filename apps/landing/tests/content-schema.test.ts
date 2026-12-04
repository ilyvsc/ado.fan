import { expect, test } from "bun:test";

import {
  albumSchema,
  lyricsFrontmatterSchema,
  songMetaSchema,
} from "../src/shared/schemas/content";

const base = {
  id: "zero",
  title: { english: "Zero" },
  length: "3:00",
  releaseDate: "2020-01-01",
};

test("meta accepts empty strings as absent", () => {
  const m = songMetaSchema.parse({
    id: "aishite",
    title: { english: "A", japanese: "" },
    length: "4:18",
    releaseDate: "2023-12-12",
    youtubeId: "U8B",
    nicoId: "",
    coverArt: "albums/utattemita",
    themeColor: "",
  });
  expect(m.nicoId).toBeUndefined();
  expect(m.themeColor).toBeUndefined();
});

test("meta without id is rejected", () => {
  expect(songMetaSchema.safeParse({ title: { english: "A" } }).success).toBe(false);
});

test("lyrics frontmatter needs language and songId", () => {
  expect(lyricsFrontmatterSchema.safeParse({ language: "en" }).success).toBe(false);
});

test("empty translator is absent", () => {
  const frontmatter = lyricsFrontmatterSchema.parse({
    language: "en",
    songId: "zero",
    translator: "",
  });
  expect(frontmatter.translator).toBeUndefined();
});

test("meta keeps what the seed accepted", () => {
  const meta = songMetaSchema.parse({
    ...base,
    length: "",
    youtubeId: null,
    somethingNew: true,
  });
  expect(meta.length).toBe("");
  expect(meta.title.japanese).toBe("");
  expect(meta.youtubeId).toBeUndefined();
  expect(meta.externalLinks).toEqual([]);
  expect(meta.credits).toBeUndefined();
  expect(meta).not.toHaveProperty("somethingNew");
});

test("release dates are normalised and invalid ones rejected", () => {
  const meta = songMetaSchema.parse({ ...base, releaseDate: "2020-01-01T00:00:00Z" });
  expect(meta.releaseDate).toBe("2020-01-01");
  expect(songMetaSchema.safeParse({ ...base, releaseDate: "soon" }).success).toBe(false);
});

test("meta description joins the array form like the seed", () => {
  const meta = songMetaSchema.parse({ ...base, description: ["a", ["b", "c"], ""] });
  expect(meta.description).toBe("a\nb\nc\n");
});

test("blank meta description is absent", () => {
  for (const description of ["", null, []]) {
    expect(songMetaSchema.parse({ ...base, description }).description).toBeUndefined();
  }
});

test("credits accept the array form and the object form", () => {
  const entry = {
    role: "Composer",
    entities: [{ name: "syudou", romanizedName: "" }],
  };
  const expected = { credits: [{ role: "Composer", entities: [{ name: "syudou" }] }] };
  expect(songMetaSchema.parse({ ...base, credits: [entry] }).credits).toEqual(expected);
  expect(songMetaSchema.parse({ ...base, credits: expected }).credits).toEqual(expected);
  expect(songMetaSchema.parse({ ...base, credits: "" }).credits).toBeUndefined();
});

test("invalid credits are rejected", () => {
  const noEntities = [{ role: "Composer", entities: [] }];
  expect(songMetaSchema.safeParse({ ...base, credits: noEntities }).success).toBe(false);
  const unknownKey = { credits: [], extra: 1 };
  expect(songMetaSchema.safeParse({ ...base, credits: unknownKey }).success).toBe(false);
});

test("external links are kept, and missing or empty means none", () => {
  const link = { type: "youtubeVideo", value: "abc", title: "Live" };
  expect(songMetaSchema.parse({ ...base, externalLinks: [link] }).externalLinks).toEqual([
    { type: "youtubeVideo", value: "abc", title: "Live" },
  ]);
  for (const externalLinks of [undefined, "", null, []]) {
    expect(songMetaSchema.parse({ ...base, externalLinks }).externalLinks).toEqual([]);
  }
});

test("malformed external links are rejected", () => {
  const malformed = [
    [{ type: "fax", value: "1" }],
    [{ type: "link", value: "" }],
    [{ type: "link", value: "https://ado.fan", title: "" }],
    "https://ado.fan",
    {},
    false,
  ];
  for (const externalLinks of malformed) {
    const result = songMetaSchema.safeParse({ ...base, externalLinks });
    expect(result.error?.issues[0]?.path[0]).toBe("externalLinks");
  }
});

test("album defaults and type", () => {
  const input = {
    id: "kyougen",
    titleEnglish: "Kyougen",
    releaseDate: "2022-01-26",
    type: "album",
    coverArt: "",
    tracks: [{ songId: "a", trackNumber: 1 }],
  };
  const album = albumSchema.parse(input);
  expect(album.titleJapanese).toBe("");
  expect(album.coverArt).toBeUndefined();
  expect(album.externalLinks).toEqual([]);
  expect(albumSchema.safeParse({ ...input, type: "mixtape" }).success).toBe(false);
  const externalLinks = [{ type: "fax", value: "1" }];
  expect(albumSchema.safeParse({ ...input, externalLinks }).success).toBe(false);
});
