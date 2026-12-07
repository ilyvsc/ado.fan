import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { SeedFixtures } from "../prisma/seeds/load-fixtures";
import type { Credits } from "../shared/schemas/credits";

import {
  loadFixtures,
  normalizeCredits,
  normalizeDescription,
  resolveCoverArt,
  seedWhenValid,
} from "../prisma/seeds/load-fixtures";
import { CreditsSchema } from "../shared/schemas/credits";

type Json = string | number | boolean | null | Array<Json> | { [key: string]: Json };

const roleCredits = [{ role: "Composer", entities: [{ name: "Ado" }] }];

let dir = "";

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "seed-fixtures-"));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function write(path: string, content: string) {
  const full = join(dir, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

function writeJson(path: string, value: Json) {
  write(path, JSON.stringify(value));
}

function song(id: string, extra: { [key: string]: Json } = {}) {
  return {
    id,
    title: { english: id.toUpperCase(), japanese: "" },
    length: "3:00",
    releaseDate: "2024-05-06",
    ...extra,
  };
}

function album(id: string, extra: { [key: string]: Json } = {}) {
  return {
    id,
    titleEnglish: id.toUpperCase(),
    titleJapanese: "",
    releaseDate: "2024-05-06",
    type: "album",
    tracks: [],
    ...extra,
  };
}

function byId<T extends { id: string }>(items: Array<T>): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

function loaded(cdnUrl?: string): SeedFixtures {
  const result = loadFixtures(dir, { cdnUrl });
  if (!result.ok) {
    throw new Error(result.errors.join("\n"));
  }
  return result.fixtures;
}

function oldNormalizeCredits(credits: Json | undefined): Credits | "" {
  if (!credits) {
    return "";
  }
  return CreditsSchema.parse(Array.isArray(credits) ? { credits } : credits);
}

function oldNormalizeDescription(
  description: string | Array<string | Array<string>> | null | undefined,
): string {
  if (!description) {
    return "";
  }
  if (Array.isArray(description)) {
    return description
      .map((item) => (Array.isArray(item) ? item.join("\n") : item))
      .join("\n");
  }
  return description;
}

function oldResolveCoverArt(path: string | null | undefined, cdn: string): string {
  const base = cdn.replace(/\/$/, "");
  if (!path) {
    return "";
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base}${normalizedPath}.webp` : normalizedPath;
}

test("a song with only the required fields loads with the old defaults", () => {
  writeJson("songs/originals/a/meta.json", song("a"));
  writeJson("albums/x.json", album("x"));
  const [seed] = loaded().songs;
  expect(seed).toStrictEqual({
    id: "a",
    titleEnglish: "A",
    titleJapanese: "",
    length: "3:00",
    releaseDate: new Date("2024-05-06"),
    description: "",
    nicoId: null,
    youtubeId: null,
    coverArt: "",
    themeColor: null,
    credits: "",
    externalLinks: [],
  });
});

test("a song accepts missing or null coverArt, themeColor, japanese title, credits and links", () => {
  writeJson("songs/originals/a/meta.json", {
    id: "a",
    title: { english: "A" },
    length: "3:00",
    releaseDate: "2024-05-06",
  });
  writeJson(
    "songs/originals/b/meta.json",
    song("b", {
      title: { english: "B", japanese: null },
      coverArt: null,
      themeColor: null,
      nicoId: null,
      youtubeId: null,
      credits: "",
      description: null,
      externalLinks: "",
    }),
  );
  writeJson(
    "songs/originals/c/meta.json",
    song("c", { coverArt: "", themeColor: "", credits: null, externalLinks: null }),
  );
  writeJson("albums/x.json", album("x"));
  const songs = loaded().songs;
  expect(songs).toHaveLength(3);
  for (const seed of songs) {
    expect(seed.coverArt).toBe("");
    expect(seed.credits).toBe("");
    expect(seed.externalLinks).toEqual([]);
    expect(seed.description).toBe("");
  }
  const bySongId = byId(songs);
  expect(bySongId.get("a")?.titleJapanese).toBeUndefined();
  expect(bySongId.get("b")?.titleJapanese).toBeNull();
  expect(bySongId.get("b")?.themeColor).toBeNull();
  expect(bySongId.get("c")?.themeColor).toBe("");
});

test("a song accepts array credits and object credits and wraps the array", () => {
  writeJson("songs/originals/a/meta.json", song("a", { credits: roleCredits }));
  writeJson(
    "songs/originals/b/meta.json",
    song("b", { credits: { credits: roleCredits } }),
  );
  writeJson("songs/originals/c/meta.json", song("c", { credits: {} }));
  writeJson("albums/x.json", album("x"));
  const bySongId = byId(loaded().songs);
  expect(bySongId.get("a")?.credits).toEqual({ credits: roleCredits });
  expect(bySongId.get("b")?.credits).toEqual({ credits: roleCredits });
  expect(bySongId.get("c")?.credits).toEqual({ credits: [] });
});

test("a song accepts string and nested array descriptions and description.md wins", () => {
  writeJson("songs/originals/a/meta.json", song("a", { description: "plain" }));
  writeJson(
    "songs/originals/b/meta.json",
    song("b", { description: ["one", ["two", "three"], "four"] }),
  );
  writeJson("songs/originals/c/meta.json", song("c", { description: ["ignored"] }));
  write("songs/originals/c/description.md", "\n  From the file.  \n");
  writeJson("albums/x.json", album("x"));
  const bySongId = byId(loaded().songs);
  expect(bySongId.get("a")?.description).toBe("plain");
  expect(bySongId.get("b")?.description).toBe("one\ntwo\nthree\nfour");
  expect(bySongId.get("c")?.description).toBe("From the file.");
});

test("a song keeps valid external links and drops an empty list entry set to null", () => {
  const links = [{ type: "youtubeVideo", value: "abc", title: null }];
  writeJson("songs/originals/a/meta.json", song("a", { externalLinks: links }));
  writeJson("albums/x.json", album("x"));
  expect(loaded().songs[0]?.externalLinks).toEqual([
    { type: "youtubeVideo", value: "abc", title: null },
  ]);
});

test("cover art resolves against the CDN like the old seed", () => {
  writeJson("songs/originals/a/meta.json", song("a", { coverArt: "covers/a" }));
  writeJson("songs/originals/b/meta.json", song("b", { coverArt: "/covers/b" }));
  writeJson("albums/x.json", album("x", { coverArt: "albums/x" }));
  const plain = loaded();
  expect(byId(plain.songs).get("a")?.coverArt).toBe("/covers/a");
  expect(byId(plain.songs).get("b")?.coverArt).toBe("/covers/b");
  expect(plain.albums[0]?.data.coverArt).toBe("/albums/x");
  const cdn = loaded("https://cdn.example/");
  expect(byId(cdn.songs).get("a")?.coverArt).toBe("https://cdn.example/covers/a.webp");
  expect(byId(cdn.songs).get("b")?.coverArt).toBe("https://cdn.example/covers/b.webp");
  expect(cdn.albums[0]?.data.coverArt).toBe("https://cdn.example/albums/x.webp");
});

test("an album accepts missing cover art, a null japanese title and array credits", () => {
  writeJson("songs/originals/a/meta.json", song("a"));
  writeJson(
    "albums/x.json",
    album("x", {
      titleJapanese: null,
      credits: roleCredits,
      tracks: [
        { songId: "a", trackNumber: 1 },
        { songId: "gone", trackNumber: 2, isBonusTrack: true },
      ],
    }),
  );
  writeJson("albums/y.json", album("y", { credits: "", externalLinks: null }));
  const albums = new Map(loaded().albums.map((a) => [a.data.id, a]));
  expect(albums.size).toBe(2);
  const first = albums.get("x");
  const second = albums.get("y");
  expect(first?.data.titleJapanese).toBeNull();
  expect(first?.data.credits).toEqual({ credits: roleCredits });
  expect(first?.data.coverArt).toBe("");
  expect(first?.tracks).toEqual([
    { songId: "a", trackNumber: 1 },
    { songId: "gone", trackNumber: 2 },
  ]);
  expect(second?.data.credits).toBe("");
  expect(second?.data.externalLinks).toEqual([]);
  expect(second?.data.releaseDate).toEqual(new Date("2024-05-06"));
});

test("lyrics read the language and song from the path and accept a null translator", () => {
  writeJson("songs/originals/a/meta.json", song("a"));
  writeJson("albums/x.json", album("x"));
  write(
    "songs/originals/a/lyrics/en.md",
    "---\ntranslator: null\n---\n\n line one \nline two\n",
  );
  write(
    "songs/originals/a/lyrics/ja.md",
    "---\nlanguage: ja\nsongId: a\ntranslator: Someone\n---\nうた\n",
  );
  const lyrics = loaded().lyrics.toSorted((a, b) => a.language.localeCompare(b.language));
  expect(lyrics).toEqual([
    { songId: "a", language: "en", translator: null, lines: ["line one", "line two"] },
    { songId: "a", language: "ja", translator: "Someone", lines: ["うた"] },
  ]);
});

test("every invalid fixture is reported with its path and nothing is returned", () => {
  writeJson("songs/originals/ok/meta.json", song("ok"));
  writeJson("songs/originals/no-id/meta.json", {
    title: { english: "x" },
    length: "1:00",
  });
  writeJson(
    "songs/originals/bad-credits/meta.json",
    song("bad-credits", { credits: { credits: [{ role: "", entities: [] }] } }),
  );
  write("songs/originals/bad-json/meta.json", "{ not json");
  writeJson(
    "songs/originals/bad-date/meta.json",
    song("bad-date", { releaseDate: "nope" }),
  );
  writeJson("albums/bad.json", album("bad", { type: "boxset" }));
  write("songs/originals/ok/lyrics/en.md", "---\nsongId: other\n---\nline\n");
  const result = loadFixtures(dir);
  expect(result.ok).toBe(false);
  if (result.ok) {
    return;
  }
  const joined = result.errors.join("\n");
  expect(result.errors).toHaveLength(6);
  for (const path of [
    "no-id/meta.json",
    "bad-credits/meta.json",
    "bad-json/meta.json",
    "bad-date/meta.json",
    "albums/bad.json",
    "ok/lyrics/en.md",
  ]) {
    expect(joined).toContain(path);
  }
  expect(joined).toContain("songId mismatch");
});

test("a missing albums directory is an error, not an empty seed", () => {
  writeJson("songs/originals/a/meta.json", song("a"));
  const result = loadFixtures(dir);
  expect(result.ok).toBe(false);
});

test("seedWhenValid never clears the database when a fixture is invalid", async () => {
  writeJson("songs/originals/ok/meta.json", song("ok"));
  writeJson("songs/originals/bad/meta.json", { id: "bad" });
  writeJson("albums/x.json", album("x"));
  const calls: Array<string> = [];
  const errors = await seedWhenValid(
    dir,
    {},
    {
      clear: async () => {
        calls.push("clear");
      },
      seed: async () => {
        calls.push("seed");
      },
    },
  );
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain("bad/meta.json");
  expect(calls).toEqual([]);
});

test("seedWhenValid clears first and then seeds the validated fixtures", async () => {
  writeJson("songs/originals/ok/meta.json", song("ok"));
  writeJson("albums/x.json", album("x"));
  const calls: Array<string> = [];
  const seeded: Array<SeedFixtures> = [];
  const errors = await seedWhenValid(
    dir,
    {},
    {
      clear: async () => {
        calls.push("clear");
      },
      seed: async (fixtures) => {
        calls.push("seed");
        seeded.push(fixtures);
      },
    },
  );
  expect(errors).toEqual([]);
  expect(calls).toEqual(["clear", "seed"]);
  expect(seeded[0]?.songs.map((s) => s.id)).toEqual(["ok"]);
});

test("normalisation matches the old seed functions for every accepted form", () => {
  const creditForms: Array<Json | undefined> = [
    undefined,
    null,
    "",
    roleCredits,
    { credits: roleCredits },
    { credits: [] },
  ];
  creditForms.forEach((form, index) => {
    const id = `c${index}`;
    writeJson(
      `songs/originals/${id}/meta.json`,
      song(id, form === undefined ? {} : { credits: form }),
    );
  });
  writeJson("albums/x.json", album("x"));
  const seeded = loaded().songs;
  creditForms.forEach((form, index) => {
    expect(byId(seeded).get(`c${index}`)?.credits).toEqual(oldNormalizeCredits(form));
  });

  const descriptionForms: Array<
    string | Array<string | Array<string>> | null | undefined
  > = [undefined, null, "", "text", ["a", "b"], ["a", ["b", "c"]], []];
  for (const form of descriptionForms) {
    expect(normalizeDescription(form)).toBe(oldNormalizeDescription(form));
  }
  expect(normalizeCredits(undefined)).toBe("");
  expect(normalizeCredits(CreditsSchema.parse({ credits: roleCredits }))).toEqual({
    credits: roleCredits,
  });

  for (const cdn of ["", "https://cdn.example", "https://cdn.example/"]) {
    for (const path of [undefined, null, "", "a/b", "/a/b"]) {
      expect(resolveCoverArt(path, cdn)).toBe(oldResolveCoverArt(path, cdn));
    }
  }
});
