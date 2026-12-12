import { expect, test } from "bun:test";

import type { FilterDef } from "../admin/types/filters";

import {
  filtersToCrud,
  getFilterSummary,
  isNumberRange,
  isStringList,
  isStringRange,
} from "../admin/lib/filters";
import { sortData } from "../admin/lib/table-sort";

const yearRange: FilterDef = {
  id: "year",
  label: "Year",
  field: "releaseDate",
  type: "year-range",
  min: 2017,
  max: 2025,
};
const dateRange: FilterDef = {
  id: "dates",
  label: "Dates",
  field: "createdAt",
  type: "date-range",
};
const multi: FilterDef = {
  id: "role",
  label: "Role",
  field: "role",
  type: "multi-select",
};

test("range guards check length and element types", () => {
  expect(isNumberRange([1, 2])).toBe(true);
  expect(isNumberRange(["1", "2"])).toBe(false);
  expect(isNumberRange(["1"])).toBe(false);
  expect(isNumberRange("2020")).toBe(false);
  expect(isNumberRange(null)).toBe(false);
  expect(isStringRange(["a", ""])).toBe(true);
  expect(isStringRange([1, 2])).toBe(false);
  expect(isStringList(["a", "b"])).toBe(true);
  expect(isStringList([])).toBe(true);
  expect(isStringList("a")).toBe(false);
});

test("filtersToCrud turns well-formed ranges into gte and lte filters", () => {
  expect(filtersToCrud([yearRange], { year: [2020, 2022] })).toEqual([
    { field: "releaseDate", operator: "gte", value: 2020 },
    { field: "releaseDate", operator: "lte", value: 2022 },
  ]);
  expect(filtersToCrud([dateRange], { dates: ["2024-01-01", ""] })).toEqual([
    { field: "createdAt", operator: "gte", value: "2024-01-01" },
  ]);
});

test("filtersToCrud skips a malformed range instead of reading it as a range", () => {
  expect(filtersToCrud([yearRange], { year: "2020" })).toEqual([]);
  expect(filtersToCrud([yearRange], { year: ["2020", "2022"] })).toEqual([]);
  expect(filtersToCrud([dateRange], { dates: [1, 2] })).toEqual([]);
});

test("getFilterSummary formats ranges and lists and never throws on a mismatch", () => {
  expect(getFilterSummary(yearRange, [2020, 2020])).toBe("2020");
  expect(getFilterSummary(yearRange, [2020, 2022])).toBe("2020-2022");
  expect(getFilterSummary(dateRange, ["2024-01-01", "2024-02-01"])).toBe(
    "2024-01-01 → 2024-02-01",
  );
  expect(getFilterSummary(dateRange, ["", "2024-02-01"])).toBe("until 2024-02-01");
  expect(getFilterSummary(multi, ["admin", "contributor"])).toBe("admin, contributor");
  expect(getFilterSummary(multi, "admin")).toBe("admin");
  expect(getFilterSummary(yearRange, "oops")).toBe("oops");
});

test("sortData orders strings, numbers and dates and keeps nulls together", () => {
  const rows = [
    { id: "b", n: 2, at: new Date(2020, 1, 1), s: null },
    { id: "a", n: 10, at: new Date(2019, 1, 1), s: "x" },
    { id: "c", n: 1, at: new Date(2021, 1, 1), s: "a" },
  ];
  expect(sortData(rows, [{ id: "id", desc: false }]).map((r) => r.id)).toEqual([
    "a",
    "b",
    "c",
  ]);
  expect(sortData(rows, [{ id: "n", desc: false }]).map((r) => r.id)).toEqual([
    "c",
    "b",
    "a",
  ]);
  expect(sortData(rows, [{ id: "at", desc: true }]).map((r) => r.id)).toEqual([
    "c",
    "b",
    "a",
  ]);
  expect(sortData(rows, [{ id: "s", desc: false }]).map((r) => r.id)).toEqual([
    "b",
    "c",
    "a",
  ]);
});

test("sortData puts nulls before dates and orders the dates when a column has both", () => {
  const rows = [
    { id: "late", v: new Date(2021, 1, 1) },
    { id: "none", v: null },
    { id: "early", v: new Date(2019, 1, 1) },
    { id: "mid", v: new Date(2020, 1, 1) },
  ];
  expect(sortData(rows, [{ id: "v", desc: false }]).map((r) => r.id)).toEqual([
    "none",
    "early",
    "mid",
    "late",
  ]);
  expect(sortData(rows, [{ id: "v", desc: true }]).map((r) => r.id)).toEqual([
    "late",
    "mid",
    "early",
    "none",
  ]);
});

test("sortData compares a column of mixed types as text instead of throwing", () => {
  const rows = [
    { id: "date", v: new Date(2020, 1, 1) },
    { id: "null", v: null },
    { id: "five", v: 5 },
    { id: "flag", v: true },
  ];
  expect(sortData(rows, [{ id: "v", desc: false }]).map((r) => r.id)).toEqual([
    "null",
    "flag",
    "five",
    "date",
  ]);
  expect(sortData(rows, [{ id: "missing", desc: false }]).map((r) => r.id)).toEqual([
    "date",
    "null",
    "five",
    "flag",
  ]);
});
