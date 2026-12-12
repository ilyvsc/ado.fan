import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import type { SongListItem } from "../src/types/song";

import { LyricsSongDisplay } from "../src/features/lyrics/search/components/LyricsSongDisplay";
import SearchApp from "../src/features/lyrics/search/SearchApp";

const songs: Array<SongListItem> = [
  {
    id: "usseewa",
    title: { english: "Usseewa", japanese: "うっせぇわ" },
    length: "3:23",
    releaseDate: "2020-10-23",
    coverArt: "",
  },
];

const count = (html: string, part: string) => html.split(part).length - 1;
const links = (html: string) => count(html, 'href="/search/usseewa"');

test("the build renders both views and lets the screen width pick one", () => {
  const html = renderToString(createElement(SearchApp, { songs, recommended: [] }));

  expect(html).toMatch(/class="flex flex-col divide-y [^"]*\bmd:hidden\b/);
  expect(html).toMatch(/class="grid grid-cols-2 [^"]*\bmax-md:hidden\b/);
  expect(links(html)).toBe(2);
});

test("a chosen view renders only itself", () => {
  const html = renderToString(
    createElement(LyricsSongDisplay, {
      songs,
      viewMode: "list",
      favorites: new Set<string>(),
      onToggleFavorite: () => undefined,
    }),
  );

  expect(links(html)).toBe(1);
  expect(html).not.toContain("md:hidden");
});
