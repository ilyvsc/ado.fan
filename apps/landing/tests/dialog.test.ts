import { expect, test } from "bun:test";

import { needsReveal } from "../src/shared/lib/dialog";

const card = { name: "card" };
const other = { name: "other" };

test("keyboard focus brings its target into view", () => {
  expect(needsReveal(card, true, null)).toBe(true);
});

test("pointer focus leaves the page where it is", () => {
  expect(needsReveal(card, false, null)).toBe(false);
});

test("focus handed back by a closing dialog leaves the page where it is", () => {
  expect(needsReveal(card, true, card)).toBe(false);
});

test("other targets are still revealed while a dialog remembers its opener", () => {
  expect(needsReveal(other, true, card)).toBe(true);
});
