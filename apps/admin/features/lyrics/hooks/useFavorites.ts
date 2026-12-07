"use client";

import { useCallback, useMemo } from "react";

import { storedIdsSchema, useLocalStorage } from "./useLocalStorage";

export function useFavorites() {
  const [ids, setIds] = useLocalStorage("ado-favorites", [], storedIdsSchema);

  const favoriteIds = useMemo(() => new Set(ids), [ids]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setIds((prev) => {
        const set = new Set(prev);
        if (set.has(id)) {
          set.delete(id);
        } else {
          set.add(id);
        }
        return [...set];
      });
    },
    [setIds],
  );

  return { favoriteIds, toggleFavorite };
}
