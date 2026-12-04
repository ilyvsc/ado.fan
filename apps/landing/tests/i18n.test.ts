import { expect, test } from "bun:test";

import { en, lyricsLanguageLabel, plural, t } from "../src/i18n";

test("t returns the dictionary value", () => {
  expect(t("notFoundTitle")).toBe(en.notFoundTitle);
});

test("plural picks one and other", () => {
  expect(plural(1, { one: "1 song", other: "songs" })).toBe("1 song");
  expect(plural(5, { one: "1 song", other: "songs" })).toBe("songs");
});

test("lyricsLanguageLabel", () => {
  expect(lyricsLanguageLabel("romaji")).toBe("Romaji");
  expect(lyricsLanguageLabel("fr")).toBe("fr");
});

test("lyricsLanguageLabel names english and japanese", () => {
  expect(lyricsLanguageLabel("en")).toBe("English");
  expect(lyricsLanguageLabel("ja")).toBe("日本語");
});

test("lyricsLanguageLabel keeps a code that matches an object property", () => {
  expect(lyricsLanguageLabel("constructor")).toBe("constructor");
});

test("the not found description is 70 to 160 characters", () => {
  expect(en.notFoundDescription.length).toBeGreaterThanOrEqual(70);
  expect(en.notFoundDescription.length).toBeLessThanOrEqual(160);
});

test("the home title and description fit the limits", () => {
  expect(en.homeTitle).toBe("ado.fan - Ado Fan Tribute Site");
  expect(en.homeDescription.length).toBeGreaterThanOrEqual(70);
  expect(en.homeDescription.length).toBeLessThanOrEqual(160);
});
