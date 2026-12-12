import { expect, test } from "bun:test";

import type { Song, SongListItem } from "../src/types/song";

import { buildSearchIndex, searchSongs } from "../src/features/lyrics/search/search";

function song(id: string, english: string, japanese = ""): SongListItem {
  return {
    id,
    title: { english, japanese },
    length: "3:00",
    releaseDate: "2020-01-01",
    coverArt: "",
  };
}

const index = buildSearchIndex([
  song("usseewa", "Usseewa", "うっせぇわ"),
  song("readymade", "Readymade", "レディメイド"),
  song("new-genesis", "New Genesis"),
  song("show", "Show", "唱 Show"),
]);

const ids = (songs: Array<SongListItem>) => songs.map(({ id }) => id);

test("an English title is found", () => {
  expect(ids(searchSongs(index, "usseewa"))).toEqual(["usseewa"]);
});

test("a Japanese title is found", () => {
  expect(ids(searchSongs(index, "うっせぇわ"))).toEqual(["usseewa"]);
});

test("matching ignores case in both titles", () => {
  expect(ids(searchSongs(index, "USSEEWA"))).toEqual(["usseewa"]);
  expect(ids(searchSongs(index, "唱 sHOW"))).toEqual(["show"]);
});

test("a substring matches and surrounding whitespace is ignored", () => {
  expect(ids(searchSongs(index, "  dymad  "))).toEqual(["readymade"]);
});

test("a blank query returns nothing, songs without a Japanese title included", () => {
  expect(searchSongs(index, "")).toEqual([]);
  expect(searchSongs(index, "  ")).toEqual([]);
  expect(searchSongs(index, "　")).toEqual([]);
});

test("a query with no match returns nothing", () => {
  expect(searchSongs(index, "zzz")).toEqual([]);
});

test("matches come by English title, then Japanese title", () => {
  const unsorted = buildSearchIndex([
    song("c", "beta mix"),
    song("b", "Alpha mix", "い"),
    song("d", "Gamma mix"),
    song("a", "Alpha mix", "あ"),
  ]);
  expect(ids(unsorted)).toEqual(["a", "b", "c", "d"]);
  expect(ids(searchSongs(unsorted, "mix"))).toEqual(["a", "b", "c", "d"]);
});

test("every match is returned, with no result limit", () => {
  const many = buildSearchIndex(
    Array.from({ length: 150 }, (_, n) => song(`s${n}`, `Song ${n}`)),
  );
  expect(searchSongs(many, "song")).toHaveLength(150);
});

test("the index carries only the list fields", () => {
  const full: Song = {
    ...song("full", "Full"),
    themeColor: "#000000",
    description: "A description",
    youtubeId: "abc",
    nicoId: "sm1",
    credits: { credits: [{ role: "Vocal", entities: [{ name: "Ado" }] }] },
    externalLinks: [],
    albumTrack: { trackNumber: 1, album: { id: "x", title: song("x", "X").title } },
  };
  const [entry] = buildSearchIndex([full]);
  expect(Object.keys(entry ?? {}).toSorted()).toEqual([
    "coverArt",
    "id",
    "length",
    "releaseDate",
    "themeColor",
    "title",
  ]);
});
