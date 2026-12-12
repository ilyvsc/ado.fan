import { useMemo, useSyncExternalStore } from "react";

import { readIds, readStored, RECENT_KEY, watchStorage } from "./stored-ids";

export function useRecentlyViewed(known: ReadonlySet<string>) {
  const raw = useSyncExternalStore(
    watchStorage,
    () => readStored(RECENT_KEY),
    () => null,
  );
  const recentIds = useMemo(() => readIds(raw, known), [raw, known]);

  return { recentIds };
}
