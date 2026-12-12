import { expect, test } from "bun:test";

import {
  parseLyricsUrlState,
  selectLyricsLanguage,
  serializeLyricsUrlState,
  swapLyricsLanguages,
} from "../src/features/lyrics/reader/url-state";

const languages = ["en", "ja", "romaji"];

const parse = (query: string, codes = languages) =>
  parseLyricsUrlState(new URLSearchParams(query), codes);

const roundTrip = (query: string) =>
  serializeLyricsUrlState(parse(query), new URLSearchParams(query)).toString();

test("no params compare the first two languages", () => {
  expect(parse("")).toEqual({ mode: "compare", left: "en", right: "ja" });
});

test("lang opens that language in tabs", () => {
  expect(parse("?lang=ja")).toEqual({ mode: "tabs", left: "ja", right: "ja" });
});

test("lang wins over mode and left, and keeps a valid right", () => {
  expect(parse("?lang=ja&left=en&right=romaji&mode=lined")).toEqual({
    mode: "tabs",
    left: "ja",
    right: "romaji",
  });
});

test("left and right pick the compared languages", () => {
  expect(parse("?left=en&right=romaji")).toEqual({
    mode: "compare",
    left: "en",
    right: "romaji",
  });
});

test("mode=lined keeps the default languages", () => {
  expect(parse("?mode=lined")).toEqual({ mode: "lined", left: "en", right: "ja" });
});

test("an unknown language or mode falls back to the defaults", () => {
  const fallback = { mode: "compare" as const, left: "en", right: "ja" };
  expect(parse("?lang=xx")).toEqual(fallback);
  expect(parse("?left=xx&right=yy")).toEqual(fallback);
  expect(parse("?mode=tabs")).toEqual(fallback);
  expect(parse("?lang=")).toEqual(fallback);
});

test("left without right takes the default right", () => {
  expect(parse("?left=romaji")).toEqual({
    mode: "compare",
    left: "romaji",
    right: "ja",
  });
});

test("equal sides move the right one to another language", () => {
  expect(parse("?left=ja")).toEqual({ mode: "compare", left: "ja", right: "en" });
  expect(parse("?left=en&right=en")).toEqual({
    mode: "compare",
    left: "en",
    right: "ja",
  });
});

test("one language fills both sides, no language falls back to japanese", () => {
  expect(parse("", ["romaji"])).toEqual({
    mode: "compare",
    left: "romaji",
    right: "romaji",
  });
  expect(parse("", [])).toEqual({ mode: "compare", left: "ja", right: "ja" });
});

test("serializing the parsed params gives the normalized params", () => {
  expect(
    [
      "?lang=ja",
      "?left=en&right=romaji",
      "?mode=lined",
      "?lang=xx",
      "",
      "?left=romaji",
    ].map(roundTrip),
  ).toEqual([
    "lang=ja",
    "left=en&right=romaji",
    "left=en&right=ja&mode=lined",
    "left=en&right=ja",
    "left=en&right=ja",
    "left=romaji&right=ja",
  ]);
});

test("serializing keeps foreign params and leaves the base untouched", () => {
  const base = new URLSearchParams("utm_source=x&left=en&mode=lined");
  const next = serializeLyricsUrlState({ mode: "tabs", left: "ja", right: "en" }, base);
  expect(next.toString()).toBe("utm_source=x&lang=ja");
  expect(base.toString()).toBe("utm_source=x&left=en&mode=lined");
});

test("picking the other side's language swaps the sides", () => {
  const state = { mode: "lined" as const, left: "en", right: "ja" };
  const swapped = { mode: "lined" as const, left: "ja", right: "en" };
  expect(selectLyricsLanguage(state, "left", "ja")).toEqual(swapped);
  expect(selectLyricsLanguage(state, "right", "en")).toEqual(swapped);
  expect(swapLyricsLanguages(state)).toEqual(swapped);
});

test("picking a third language or a tab changes one side only", () => {
  expect(
    selectLyricsLanguage({ mode: "compare", left: "en", right: "ja" }, "right", "romaji"),
  ).toEqual({ mode: "compare", left: "en", right: "romaji" });
  expect(
    selectLyricsLanguage({ mode: "tabs", left: "en", right: "ja" }, "left", "ja"),
  ).toEqual({ mode: "tabs", left: "ja", right: "ja" });
});
