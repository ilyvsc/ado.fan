import { expect, test } from "bun:test";

import { isDate, isDateInput, isTextLike } from "../shared/lib/guards";
import { parseCredits } from "../shared/schemas/credits";
import { toExternalLinksColumn } from "../shared/schemas/externalLinks";

const credits = {
  credits: [{ role: "Composer", entities: [{ name: "Ado" }] }],
};

test("toExternalLinksColumn passes plain form links through unchanged", () => {
  const links = [
    { type: "youtubeVideo", value: "abc", title: null, description: null },
    { type: "link", value: "https://example.com", title: "Site" },
  ];
  expect(toExternalLinksColumn(links)).toEqual(links);
});

test("toExternalLinksColumn keeps entries whose optional fields are undefined", () => {
  const links = [{ type: "link", value: "", title: undefined, description: undefined }];
  expect(toExternalLinksColumn(links)).toEqual(links);
  expect(JSON.stringify(toExternalLinksColumn(links))).toBe(
    '[{"type":"link","value":""}]',
  );
});

test("toExternalLinksColumn leaves an absent list absent and keeps an empty one", () => {
  expect(toExternalLinksColumn(undefined)).toBeUndefined();
  expect(toExternalLinksColumn([])).toEqual([]);
});

test("toExternalLinksColumn rejects values that are not JSON", () => {
  expect(() => toExternalLinksColumn([{ at: new Date(0) }])).toThrow();
  expect(() => toExternalLinksColumn([() => 1])).toThrow();
  expect(() => toExternalLinksColumn([Number.NaN])).toThrow();
});

test("parseCredits reads plain and string-encoded credits and tolerates bad data", () => {
  expect(parseCredits(credits)).toEqual(credits);
  expect(parseCredits(JSON.stringify(credits))).toEqual(credits);
  expect(parseCredits(JSON.stringify(JSON.stringify(credits)))).toEqual(credits);
  expect(parseCredits(null)).toBeNull();
  expect(parseCredits("not json")).toBeNull();
  expect(parseCredits(["nope"])).toBeNull();
  expect(parseCredits({ credits: [{ role: "", entities: [] }] })).toBeNull();
});

test("display guards accept text, numbers and dates only", () => {
  expect(isTextLike("a")).toBe(true);
  expect(isTextLike(3)).toBe(true);
  expect(isTextLike(null)).toBe(false);
  expect(isTextLike({})).toBe(false);
  expect(isDate(new Date(0))).toBe(true);
  expect(isDate("2020-01-01")).toBe(false);
  expect(isDateInput("2020-01-01")).toBe(true);
  expect(isDateInput(1_600_000_000_000)).toBe(true);
  expect(isDateInput(new Date(0))).toBe(true);
  expect(isDateInput({})).toBe(false);
  expect(isDateInput(null)).toBe(false);
});
