import { expect, test } from "bun:test";

import {
  jsonLdScript,
  pageTitle,
  songDescription,
  songPageTitle,
  songTitle,
} from "../src/shared/lib/seo";

test("japanese title in parentheses", () => {
  expect(songTitle({ title: { english: "Usseewa", japanese: "うっせぇわ" } })).toBe(
    "Usseewa (うっせぇわ)",
  );
});

test("empty japanese title has no parentheses", () => {
  expect(songTitle({ title: { english: "Aishite Aishite Aishite", japanese: "" } })).toBe(
    "Aishite Aishite Aishite",
  );
});

test("fallback description is 70 to 160 for the shortest and longest titles", () => {
  for (const english of [
    "Zero",
    "Sakura Biyori and Time Machine and a very long extra subtitle here",
  ]) {
    const d = songDescription({
      title: { english, japanese: "" },
      releaseDate: "2021-08-13",
    });
    expect(d.length).toBeGreaterThanOrEqual(70);
    expect(d.length).toBeLessThanOrEqual(160);
  }
});

test("fallback description names the title and the release month", () => {
  expect(
    songDescription({
      title: { english: "Zero", japanese: "" },
      releaseDate: "2021-08-13",
    }),
  ).toBe(
    "Read Zero lyrics by Ado in Japanese, English, and romaji. Released August 2021.",
  );
});

test("fallback description stays within bounds for a 70 character title", () => {
  const d = songDescription({
    title: { english: "x".repeat(70), japanese: "" },
    releaseDate: "2021-12-31",
  });
  expect(d.length).toBeGreaterThanOrEqual(70);
  expect(d.length).toBeLessThanOrEqual(160);
});

test("fallback description is cut when the title is very long", () => {
  const d = songDescription({
    title: { english: "word ".repeat(60).trim(), japanese: "" },
    releaseDate: "2021-08-13",
  });
  expect(d.length).toBeGreaterThanOrEqual(70);
  expect(d.length).toBeLessThanOrEqual(160);
});

test("a long description.md is cut to 160 on a word boundary", () => {
  const d = songDescription({
    title: { english: "A", japanese: "" },
    releaseDate: "2021-08-13",
    description: "word ".repeat(100).trim(),
  });
  expect(d.length).toBeLessThanOrEqual(160);
  expect(d.endsWith("wor")).toBe(false);
});

test("a long description.md never splits a word", () => {
  const d = songDescription({
    title: { english: "A", japanese: "" },
    releaseDate: "2021-08-13",
    description: "words ".repeat(100),
  });
  expect(d.length).toBeLessThanOrEqual(160);
  expect(d.split(/\s+/).filter((token) => token !== "words")).toEqual([]);
});

test("description.md uses only its first paragraph", () => {
  const first =
    "A song about the loneliness of being unseen and the wish to be heard by someone.";
  const d = songDescription({
    title: { english: "A", japanese: "" },
    releaseDate: "2021-08-13",
    description: `${first}\n\nSecond paragraph that must not appear.`,
  });
  expect(d).toBe(first);
});

test("a short description.md is extended to at least 70 characters", () => {
  const d = songDescription({
    title: { english: "Zero", japanese: "" },
    releaseDate: "2021-08-13",
    description: "A short note.",
  });
  expect(d.startsWith("A short note.")).toBe(true);
  expect(d.length).toBeGreaterThanOrEqual(70);
  expect(d.length).toBeLessThanOrEqual(160);
});

test("a short description.md that cannot be extended falls back", () => {
  const d = songDescription({
    title: { english: "x".repeat(120), japanese: "" },
    releaseDate: "2021-08-13",
    description: "A.",
  });
  expect(d.length).toBeGreaterThanOrEqual(70);
  expect(d.length).toBeLessThanOrEqual(160);
});

test("page title uses the template", () => {
  expect(pageTitle("Ado Song Lyrics - Browse All Songs")).toBe(
    "Ado Song Lyrics - Browse All Songs - ado.fan",
  );
});

test("empty page title is the site default", () => {
  expect(pageTitle("")).toBe("ado.fan - A Fan Tribute to Ado");
});

test("song page title carries the japanese title in parentheses", () => {
  const title = songPageTitle({ title: { english: "Usseewa", japanese: "うっせぇわ" } });
  expect(title).toBe("Usseewa (うっせぇわ) Lyrics - ado.fan");
  expect(title.length).toBeLessThanOrEqual(65);
});

test("song page title drops the japanese part when it is too long", () => {
  const title = songPageTitle({
    title: {
      english: "Sakura Biyori and Time Machine",
      japanese: "桜日和とタイムマシーン桜日和とタイムマシーン",
    },
  });
  expect(title).toBe("Sakura Biyori and Time Machine Lyrics - ado.fan");
  expect(title.length).toBeLessThanOrEqual(65);
});

test("song page title cuts a long english title without splitting a word", () => {
  const english = "Sakura Biyori and Time Machine at the Summer Fest";
  expect(english.length).toBe(49);
  const title = songPageTitle({ title: { english, japanese: "桜日和" } });
  expect(title.length).toBeLessThanOrEqual(65);
  expect(title.endsWith(" Lyrics - ado.fan")).toBe(true);
  const kept = title.slice(0, -" Lyrics - ado.fan".length).split(" ");
  expect(kept).toEqual(english.split(" ").slice(0, kept.length));
});

test("song page title hard cuts a single word that cannot fit", () => {
  const title = songPageTitle({ title: { english: "x".repeat(80), japanese: "" } });
  expect(title.length).toBeLessThanOrEqual(65);
  expect(title.endsWith(" Lyrics - ado.fan")).toBe(true);
  expect(title.startsWith("xxx")).toBe(true);
});

test("song page title keeps the punctuation of an english title that fits", () => {
  const title = songPageTitle({
    title: { english: "Backlight!", japanese: "逆光".repeat(30) },
  });
  expect(title).toBe("Backlight! Lyrics - ado.fan");
});

test("song page title leaves no punctuation or space at the cut", () => {
  const english = "Sakura Biyori and Time Machine - Extraordinarily-Long";
  expect(songPageTitle({ title: { english, japanese: "" } })).toBe(
    "Sakura Biyori and Time Machine Lyrics - ado.fan",
  );
});

test("json-ld script text cannot close the script tag", () => {
  const value = { name: "</script><script>alert(1)</script>" };
  const text = jsonLdScript(value);
  expect(text).not.toContain("<");
  expect(JSON.parse(text)).toEqual(value);
});

test("json-ld script text escapes every less-than sign", () => {
  const value = { a: "<", b: ["<!--", "x < y"] };
  const text = jsonLdScript(value);
  expect(text).not.toContain("<");
  expect(JSON.parse(text)).toEqual(value);
});
