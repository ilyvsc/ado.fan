import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import type { SearchFilters } from "../utils/filters";

import { parseSearchFilters, serializeSearchFilters } from "../utils/filters";

const URL_SYNC_DEBOUNCE_MS = 300;

const neverChanges = () => () => undefined;

function replaceSearch(search: string): void {
  if (search === window.location.search.slice(1)) {
    return;
  }
  const { pathname } = window.location;
  window.history.replaceState(
    window.history.state,
    "",
    search ? `${pathname}?${search}` : pathname,
  );
}

export function useSearchFilters() {
  const arrived = useSyncExternalStore(
    neverChanges,
    () => window.location.search,
    () => "",
  );
  const [changed, setChanged] = useState<SearchFilters | null>(null);

  useEffect(() => {
    if (!changed) {
      return;
    }
    const timer = setTimeout(
      replaceSearch,
      URL_SYNC_DEBOUNCE_MS,
      serializeSearchFilters(changed),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [changed]);

  const update = useCallback((patch: Partial<SearchFilters>) => {
    setChanged((current) => ({
      ...(current ?? parseSearchFilters(window.location.search)),
      ...patch,
    }));
  }, []);

  return { filters: changed ?? parseSearchFilters(arrived), update };
}
