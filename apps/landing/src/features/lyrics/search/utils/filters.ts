import type { SongSortOption } from "@/types/song";

const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 50;

const SORTS: Array<SongSortOption> = ["az", "za", "newest", "oldest"];

export interface SearchFilters {
  query: string;
  sort: SongSortOption;
  year: number | null;
  saved: boolean;
}

export function normalizeQuery(raw: string): string {
  const query = raw.trim().toLowerCase().slice(0, MAX_QUERY_LENGTH);
  return query.length < MIN_QUERY_LENGTH ? "" : query;
}

export function toSort(value: string | null): SongSortOption {
  return SORTS.find((sort) => sort === value) ?? "az";
}

export function parseSearchFilters(search: string): SearchFilters {
  const params = new URLSearchParams(search);
  const year = Number(params.get("year"));
  return {
    query: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
    sort: toSort(params.get("sort")),
    year: Number.isInteger(year) && year > 0 ? year : null,
    saved: params.get("saved") === "1",
  };
}

export function serializeSearchFilters({
  query,
  sort,
  year,
  saved,
}: SearchFilters): string {
  const params = new URLSearchParams();
  if (query) {
    params.set("q", query);
  }
  if (sort !== "az") {
    params.set("sort", sort);
  }
  if (year !== null) {
    params.set("year", String(year));
  }
  if (saved) {
    params.set("saved", "1");
  }
  return params.toString();
}
