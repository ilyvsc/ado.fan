import { useEffect, useState } from "react";
import { z } from "zod";

import type { SongListItem } from "@/types/song";

const SongListSchema = z.array(
  z.object({
    id: z.string(),
    title: z.object({ english: z.string(), japanese: z.string() }),
    length: z.string(),
    releaseDate: z.string(),
    coverArt: z.string(),
    themeColor: z.string().optional(),
  }),
);

const SEARCH_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

async function fetchSongSearch(
  query: string,
  signal: AbortSignal,
): Promise<Array<SongListItem>> {
  const res = await fetch(`/api/songs/search?q=${encodeURIComponent(query)}`, {
    signal,
  });

  if (!res.ok) {
    throw new Error(String(res.status));
  }

  const parsed = SongListSchema.safeParse(await res.json());
  return parsed.success ? parsed.data : [];
}

export function useSongSearch(query: string) {
  const trimmedQuery = query.trim().toLowerCase();
  const tooShort = trimmedQuery.length < MIN_QUERY_LENGTH;

  const [state, setState] = useState<{
    results: Array<SongListItem>;
    loading: boolean;
    error: string | null;
  }>({ results: [], loading: false, error: null });

  useEffect(() => {
    if (tooShort) {
      return;
    }

    const controller = new AbortController();
    const search = async () => {
      setState({ results: [], loading: true, error: null });

      try {
        const results = await fetchSongSearch(trimmedQuery, controller.signal);
        setState({ results, loading: false, error: null });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setState({
          results: [],
          loading: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    };
    const timer = setTimeout(() => {
      void search();
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, tooShort]);

  return tooShort ? { results: [], loading: false, error: null } : state;
}
