import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import LyricsModes from "../src/features/lyrics/reader/LyricsModes";

const languages = [
  { code: "en", label: "English", lines: ["first english line"] },
  { code: "ja", label: "日本語", lines: ["first japanese line"] },
  { code: "romaji", label: "Romaji", lines: ["first romaji line"] },
];

test("the build renders the default view, so hydration moves nothing", () => {
  const html = renderToString(createElement(LyricsModes, { languages }, "static lyrics"));

  expect(html).toContain('id="lyrics-heading"');
  expect(html).toContain("first english line");
  expect(html).toContain("first japanese line");
  expect(html).not.toContain("first romaji line");
  expect(html).toContain("static lyrics");
});

test("the built controls stay hidden until the page marks scripting as available", () => {
  const html = renderToString(createElement(LyricsModes, { languages }));

  expect(html).toMatch(
    /<section aria-labelledby="lyrics-heading" class="[^"]*\bhidden group-data-enhanced\/lyrics:block\b/,
  );
});
