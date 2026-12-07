"use client";

import { useCallback } from "react";

import { storedIdsSchema, useLocalStorage } from "./useLocalStorage";

const MAX_ITEMS = 8;

export function useRecentlyViewed() {
  const [recentIds, setRecentIds] = useLocalStorage(
    "ado-recently-viewed",
    [],
    storedIdsSchema,
  );

  const addRecentSong = useCallback(
    (id: string) => {
      setRecentIds((prev) => [id, ...prev.filter((i) => i !== id)].slice(0, MAX_ITEMS));
    },
    [setRecentIds],
  );

  return { recentIds, addRecentSong };
}
