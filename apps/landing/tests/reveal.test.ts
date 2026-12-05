import { expect, test } from "bun:test";

import { hasReached } from "../src/shared/lib/reveal";

const seen = (isIntersecting: boolean, top: number) => ({
  isIntersecting,
  boundingClientRect: { top },
});

test("content below the viewport keeps waiting", () => {
  expect(hasReached([seen(false, 900)])).toBe(false);
});

test("content scrolled into view is revealed", () => {
  expect(hasReached([seen(true, 600)])).toBe(true);
});

test("content already scrolled past is revealed at once", () => {
  expect(hasReached([seen(false, -400)])).toBe(true);
});
