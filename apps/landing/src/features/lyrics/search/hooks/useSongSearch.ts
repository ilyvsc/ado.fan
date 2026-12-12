import { useEffect, useMemo, useState } from "react";

import type { SongListItem } from "@/types/song";

import { searchSongs } from "../search";
import { normalizeQuery } from "../utils/filters";

const SEARCH_DEBOUNCE_MS = 300;
const NONE: Array<SongListItem> = [];

export function useSongSearch(songs: Array<SongListItem>, input: string) {
  const query = normalizeQuery(input);
  const [settled, setSettled] = useState("");

  useEffect(() => {
    const timer = setTimeout(setSettled, SEARCH_DEBOUNCE_MS, query);
    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  const matches = useMemo(() => searchSongs(songs, settled), [songs, settled]);

  return {
    results: query ? matches : NONE,
    pending: query !== "" && query !== settled,
  };
}
