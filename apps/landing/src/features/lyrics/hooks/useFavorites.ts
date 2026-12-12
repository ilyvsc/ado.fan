import { useMemo, useSyncExternalStore } from "react";

import {
  FAVORITES_KEY,
  readIds,
  readStored,
  toggleFavorite,
  watchStorage,
} from "./stored-ids";

export function useFavorites(known: ReadonlySet<string>) {
  const raw = useSyncExternalStore(
    watchStorage,
    () => readStored(FAVORITES_KEY),
    () => null,
  );
  const favoriteIds = useMemo(() => new Set(readIds(raw, known)), [raw, known]);

  return { favoriteIds, toggleFavorite };
}
