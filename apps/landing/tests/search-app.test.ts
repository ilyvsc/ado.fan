import { describe, expect, test } from "bun:test";

import type { SongListItem } from "../src/types/song";

import {
  normalizeQuery,
  parseSearchFilters,
  serializeSearchFilters,
} from "../src/features/lyrics/search/utils/filters";
import {
  activeLetters,
  applySortAndFilter,
  availableYears,
  groupByLetter,
  PAGE_SIZE,
  paginate,
  sortSongs,
} from "../src/features/lyrics/search/utils/sort";

function song(id: string, english: string, releaseDate: string): SongListItem {
  return {
    id,
    title: { english, japanese: "" },
    length: "3:00",
    releaseDate,
    coverArt: "",
  };
}

const songs = [
  song("zero", "0", "2024-05-01"),
  song("aqua", "Aqua", "2022-01-01"),
  song("backlight", "backlight", "2022-12-31"),
  song("ashura", "Ashura", "2023-06-15"),
];

const ids = (list: Array<SongListItem>) => list.map((entry) => entry.id);

describe("sorting", () => {
  test("a to z and z to a ignore letter case", () => {
    expect(ids(sortSongs(songs, "az"))).toEqual(["zero", "aqua", "ashura", "backlight"]);
    expect(ids(sortSongs(songs, "za"))).toEqual(["backlight", "ashura", "aqua", "zero"]);
  });

  test("newest and oldest follow the release date", () => {
    expect(ids(sortSongs(songs, "newest"))).toEqual([
      "zero",
      "ashura",
      "backlight",
      "aqua",
    ]);
    expect(ids(sortSongs(songs, "oldest"))).toEqual([
      "aqua",
      "backlight",
      "ashura",
      "zero",
    ]);
  });

  test("songs released on the same day keep their order and the input is untouched", () => {
    const twins = [song("b", "B", "2024-01-01"), song("a", "A", "2024-01-01")];
    expect(ids(sortSongs(twins, "newest"))).toEqual(["b", "a"]);
    expect(ids(sortSongs(twins, "az"))).toEqual(["a", "b"]);
    expect(ids(twins)).toEqual(["b", "a"]);
  });
});

describe("filtering", () => {
  test("a year keeps that calendar year, first and last day included", () => {
    expect(ids(applySortAndFilter(songs, "az", 2022))).toEqual(["aqua", "backlight"]);
  });

  test("no year keeps everything and an unused year keeps nothing", () => {
    expect(applySortAndFilter(songs, "az", null)).toHaveLength(4);
    expect(applySortAndFilter(songs, "az", 1999)).toEqual([]);
  });

  test("available years are unique and ascending", () => {
    expect(availableYears(songs)).toEqual([2022, 2023, 2024]);
  });
});

describe("letter groups", () => {
  test("digits and empty titles share the # group", () => {
    const groups = groupByLetter(
      sortSongs([...songs, song("blank", "", "2024-01-01")], "az"),
    );
    expect(groups.map(([letter, list]) => [letter, ids(list)])).toEqual([
      ["#", ["blank", "zero"]],
      ["A", ["aqua", "ashura"]],
      ["B", ["backlight"]],
    ]);
  });

  test("active letters are the group keys", () => {
    expect([...activeLetters(songs)].toSorted()).toEqual(["#", "A", "B"]);
  });
});

describe("pagination", () => {
  const many = Array.from({ length: 30 }, (_, index) =>
    song(`s${index}`, `Song ${index}`, "2024-01-01"),
  );

  test("the first page holds 24 songs and says there are more", () => {
    expect(PAGE_SIZE).toBe(24);
    const page = paginate(many, PAGE_SIZE);
    expect(page.visible).toHaveLength(24);
    expect(page.hasMore).toBe(true);
  });

  test("a count at or past the end shows everything", () => {
    expect(paginate(many, 30)).toEqual({ visible: many, hasMore: false });
    expect(paginate(many, 48)).toEqual({ visible: many, hasMore: false });
    expect(paginate([], PAGE_SIZE)).toEqual({ visible: [], hasMore: false });
  });
});

describe("query normalisation", () => {
  test("trims and lowercases", () => {
    expect(normalizeQuery("  UsSeEWa ")).toBe("usseewa");
  });

  test("fewer than two characters is no query", () => {
    for (const raw of ["", " ", "a", " 唱 ", "0"]) {
      expect(normalizeQuery(raw)).toBe("");
    }
    expect(normalizeQuery("ab")).toBe("ab");
    expect(normalizeQuery("新時")).toBe("新時");
  });

  test("stops at 50 characters", () => {
    expect(normalizeQuery("a".repeat(80))).toBe("a".repeat(50));
    expect(normalizeQuery(`  ${"b".repeat(50)}  `)).toBe("b".repeat(50));
  });
});

describe("filter state in the URL", () => {
  const defaults = { query: "", sort: "az", year: null, saved: false } as const;

  test("an empty search string is the default view", () => {
    expect(parseSearchFilters("")).toEqual(defaults);
    expect(serializeSearchFilters(defaults)).toBe("");
  });

  test("q, sort, year and saved are read and written", () => {
    const filters = { query: "新時代", sort: "newest", year: 2022, saved: true } as const;
    const search = serializeSearchFilters(filters);
    expect(search).toBe("q=%E6%96%B0%E6%99%82%E4%BB%A3&sort=newest&year=2022&saved=1");
    expect(parseSearchFilters(`?${search}`)).toEqual(filters);
  });

  test("unknown values fall back to the defaults", () => {
    expect(parseSearchFilters("?sort=random&year=soon&saved=yes")).toEqual(defaults);
    expect(parseSearchFilters("?year=0&sort=az")).toEqual(defaults);
    expect(parseSearchFilters("?year=2022.5")).toEqual(defaults);
  });

  test("a long q is cut to 50 characters", () => {
    expect(parseSearchFilters(`?q=${"c".repeat(70)}`).query).toBe("c".repeat(50));
  });

  test("other sorts survive a round trip", () => {
    for (const sort of ["za", "oldest"] as const) {
      const filters = { ...defaults, sort };
      expect(parseSearchFilters(serializeSearchFilters(filters))).toEqual(filters);
    }
  });
});
