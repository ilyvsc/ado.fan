import { expect, test } from "bun:test";

import { fadeFrom, scrollPositionFor, yearCounter } from "../src/shared/lib/scroll";

test("fadeFrom stays at zero until the threshold, then reaches one", () => {
  expect(fadeFrom(0, 0.5)).toBe(0);
  expect(fadeFrom(0.5, 0.5)).toBe(0);
  expect(fadeFrom(0.75, 0.5)).toBe(0.5);
  expect(fadeFrom(1, 0.5)).toBe(1);
});

test("scrollPositionFor maps the travel that centres an item onto the page scroll", () => {
  const range = { viewWidth: 1000, distance: 2000, start: 500, end: 2500 };
  expect(scrollPositionFor(1500, range)).toBe(1500);
});

test("scrollPositionFor never leaves the pinned range", () => {
  const range = { viewWidth: 1000, distance: 2000, start: 500, end: 2500 };
  expect(scrollPositionFor(100, range)).toBe(500);
  expect(scrollPositionFor(9000, range)).toBe(2500);
});

test("scrollPositionFor stays at the start when there is nothing to travel", () => {
  expect(
    scrollPositionFor(400, { viewWidth: 1000, distance: 0, start: 500, end: 500 }),
  ).toBe(500);
});

test("yearCounter pads the position and the total", () => {
  expect(yearCounter(0, 9)).toBe("01 / 09");
  expect(yearCounter(11, 12)).toBe("12 / 12");
});
