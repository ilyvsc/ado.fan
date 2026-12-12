import type { SongListItem } from "@/types/song";

import { byTitle, toListItem } from "@/shared/lib/catalog";

export function buildSearchIndex(songs: Array<SongListItem>): Array<SongListItem> {
  return songs.map(toListItem).toSorted(byTitle);
}

export function searchSongs(
  index: Array<SongListItem>,
  query: string,
): Array<SongListItem> {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }
  return index.filter(({ title }) =>
    [title.english, title.japanese].some((text) => text.toLowerCase().includes(needle)),
  );
}
