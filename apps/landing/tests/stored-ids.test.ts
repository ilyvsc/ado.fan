import { expect, test } from "bun:test";

import {
  FAVORITES_KEY,
  pushRecent,
  readIds,
  RECENT_KEY,
  toggleId,
} from "../src/features/lyrics/hooks/stored-ids";

test("null and corrupt JSON give an empty list", () => {
  expect(readIds(null, new Set(["a"]))).toEqual([]);
  expect(readIds("{not json", new Set(["a"]))).toEqual([]);
  expect(readIds('{"a":1}', new Set(["a"]))).toEqual([]);
});

test("unknown and non-string ids are dropped", () => {
  expect(readIds('["a","gone",7,null]', new Set(["a"]))).toEqual(["a"]);
});

test("the keys existing visitors already have are kept", () => {
  expect([FAVORITES_KEY, RECENT_KEY]).toEqual(["ado-favorites", "ado-recently-viewed"]);
});

test("today's stored value is a bare id array and keeps its order", () => {
  const stored = JSON.stringify(["zero", "usseewa"]);
  expect(readIds(stored, new Set(["usseewa", "zero"]))).toEqual(["zero", "usseewa"]);
});

test("empty and non-array JSON give an empty list", () => {
  expect(readIds("")).toEqual([]);
  expect(readIds('"usseewa"')).toEqual([]);
  expect(readIds("null")).toEqual([]);
});

test("without a known set every stored string survives a rewrite", () => {
  expect(readIds('["a","gone",7,null]')).toEqual(["a", "gone"]);
});

test("toggling adds at the end, removes, and never duplicates", () => {
  expect(toggleId(["a"], "b")).toEqual(["a", "b"]);
  expect(toggleId(["a", "b"], "a")).toEqual(["b"]);
  expect(toggleId(["a", "a"], "b")).toEqual(["a", "b"]);
});

test("recently viewed moves to the front and keeps eight", () => {
  const full = ["a", "b", "c", "d", "e", "f", "g", "h"];
  expect(pushRecent(full, "c")).toEqual(["c", "a", "b", "d", "e", "f", "g", "h"]);
  expect(pushRecent(full, "z")).toEqual(["z", "a", "b", "c", "d", "e", "f", "g"]);
});
