import type { SongListItem, SongSortOption } from "@/types/song";

export const PAGE_SIZE = 24;

export const LETTERS = [
  "#",
  ...Array.from({ length: 26 }, (_, index) => String.fromCodePoint(65 + index)),
];

const titles = new Intl.Collator("en");

const releaseYear = (song: SongListItem) => Number(song.releaseDate.slice(0, 4));

const byTitle = (a: SongListItem, b: SongListItem) =>
  titles.compare(a.title.english, b.title.english);

const byDate = (a: SongListItem, b: SongListItem) =>
  a.releaseDate.localeCompare(b.releaseDate);

const orders: Record<SongSortOption, (a: SongListItem, b: SongListItem) => number> = {
  az: byTitle,
  za: (a, b) => byTitle(b, a),
  newest: (a, b) => byDate(b, a),
  oldest: byDate,
};

export function sortSongs(
  songs: Array<SongListItem>,
  sort: SongSortOption,
): Array<SongListItem> {
  return songs.toSorted(orders[sort]);
}

export function applySortAndFilter(
  songs: Array<SongListItem>,
  sort: SongSortOption,
  year: number | null,
): Array<SongListItem> {
  const filtered =
    year === null ? songs : songs.filter((song) => releaseYear(song) === year);
  return sortSongs(filtered, sort);
}

export function availableYears(songs: Array<SongListItem>): Array<number> {
  return [...new Set(songs.map(releaseYear))].toSorted((a, b) => a - b);
}

function letterOf(song: SongListItem): string {
  const first = song.title.english.trim().charAt(0).toUpperCase();
  return /^\d?$/.test(first) ? "#" : first;
}

export function activeLetters(songs: Array<SongListItem>): Set<string> {
  return new Set(songs.map(letterOf));
}

export function groupByLetter(
  songs: Array<SongListItem>,
): Array<[string, Array<SongListItem>]> {
  const groups = new Map<string, Array<SongListItem>>();
  for (const song of songs) {
    const letter = letterOf(song);
    const group = groups.get(letter);
    if (group) {
      group.push(song);
    } else {
      groups.set(letter, [song]);
    }
  }
  return [...groups];
}

export function paginate(songs: Array<SongListItem>, count: number) {
  return { visible: songs.slice(0, count), hasMore: count < songs.length };
}
