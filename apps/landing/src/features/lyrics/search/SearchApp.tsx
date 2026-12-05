import { clsx } from "clsx";
import {
  Activity,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { SongListItem } from "@/types/song";

import { plural, t } from "@/i18n";
import { LAYOUT_CHANGE_EVENT } from "@/shared/lib/events";
import { songPath } from "@/shared/lib/seo";

import type { ViewMode } from "./components/LyricsSongDisplay";

import { useFavorites } from "../hooks/useFavorites";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed";
import { AlphabetStrip } from "./components/AlphabetStrip";
import { BrowsePanel } from "./components/BrowsePanel";
import { LyricsNavigation } from "./components/LyricsNavigation";
import { ScrollToTopButton } from "./components/ScrollToTopButton";
import { SearchResultsPanel } from "./components/SearchResultsPanel";
import { useDisplayPagination } from "./hooks/useDisplayPagination";
import { useIsMobile } from "./hooks/useIsMobile";
import { useSearchFilters } from "./hooks/useSearchFilters";
import { useSongSearch } from "./hooks/useSongSearch";
import {
  activeLetters,
  applySortAndFilter,
  availableYears,
  sortSongs,
} from "./utils/sort";

export default function SearchApp({
  songs,
  recommended,
}: {
  songs: Array<SongListItem>;
  recommended: Array<SongListItem>;
}) {
  const { filters, update } = useSearchFilters();
  const { query, sort, year, saved } = filters;
  const songsById = useMemo(() => new Map(songs.map((song) => [song.id, song])), [songs]);
  const known = useMemo(() => new Set(songsById.keys()), [songsById]);
  const { favoriteIds, toggleFavorite } = useFavorites(known);
  const { recentIds } = useRecentlyViewed(known);
  const isMobile = useIsMobile();
  const [chosenView, setChosenView] = useState<ViewMode | null>(null);
  const widthView = isMobile ? "list" : "grid";
  const viewMode = chosenView ?? (isMobile === undefined ? "auto" : widthView);
  const deferredQuery = useDeferredValue(query);
  const search = useSongSearch(songs, deferredQuery);

  const years = useMemo(() => availableYears(songs), [songs]);
  const recentSongs = useMemo(
    () => recentIds.flatMap((id) => songsById.get(id) ?? []),
    [recentIds, songsById],
  );
  const baseList = useMemo(
    () => (saved ? songs.filter((song) => favoriteIds.has(song.id)) : songs),
    [songs, saved, favoriteIds],
  );
  const filtered = useMemo(
    () => applySortAndFilter(baseList, sort, year),
    [baseList, sort, year],
  );
  const results = useMemo(() => sortSongs(search.results, sort), [search.results, sort]);
  const letters = useMemo(() => activeLetters(filtered), [filtered]);
  const display = useDisplayPagination(filtered);

  const searching = Boolean(deferredQuery);

  useEffect(() => {
    window.dispatchEvent(new Event(LAYOUT_CHANGE_EVENT));
  }, [searching, results, filtered, viewMode, recentSongs]);

  const showLetterGroups = !deferredQuery && sort === "az";
  const settled = Boolean(deferredQuery) && !(search.pending && results.length === 0);

  const setQuery = useCallback(
    (next: string) => {
      update({ query: next });
    },
    [update],
  );

  const openRandomSong = useCallback(() => {
    const song = songs[Math.floor(Math.random() * songs.length)];
    if (song) {
      window.location.assign(songPath(song.id));
    }
  }, [songs]);

  return (
    <div data-search-app className="min-h-screen bg-background">
      <div aria-live="polite" className="sr-only">
        {settled &&
          plural(results.length, {
            one: t("searchAnnounceOne"),
            other: t("searchAnnounceOther"),
          })
            .replace("{count}", String(results.length))
            .replace("{query}", () => deferredQuery)}
      </div>

      <LyricsNavigation
        searchQuery={query}
        onSearchChange={setQuery}
        viewMode={viewMode === "auto" ? "grid" : viewMode}
        onViewModeChange={setChosenView}
        onRandomClick={openRandomSong}
        resultCount={settled ? results.length : undefined}
        sort={sort}
        onSortChange={(next) => {
          update({ sort: next });
        }}
        totalCount={songs.length}
        availableYears={years}
        selectedYear={year}
        onYearChange={(next) => {
          update({ year: next });
        }}
        showSaved={saved}
        onToggleSaved={() => {
          update({ saved: !saved });
        }}
        savedCount={favoriteIds.size}
      />

      {showLetterGroups && (
        <AlphabetStrip letters={letters} onShowAll={display.showAll} />
      )}

      <div
        className={clsx(
          "mx-auto max-w-7xl px-4 py-6",
          showLetterGroups ? "sm:pr-14 sm:pl-6" : "sm:px-6",
        )}
      >
        <Activity mode={deferredQuery ? "hidden" : "visible"}>
          <BrowsePanel
            recentSongs={recentSongs}
            recommended={recommended}
            songs={display.visible}
            hasMore={display.hasMore}
            sentinel={display.sentinel}
            listKey={`${sort}-${year}-${saved}`}
            savedOnly={saved}
            totalCount={year !== null || saved ? filtered.length : songs.length}
            showLetterGroups={showLetterGroups}
            viewMode={viewMode}
            favorites={favoriteIds}
            onToggleFavorite={toggleFavorite}
          />
        </Activity>

        {deferredQuery && (
          <SearchResultsPanel
            query={deferredQuery}
            pending={search.pending}
            results={results}
            listKey={`search-${sort}`}
            viewMode={viewMode}
            favorites={favoriteIds}
            onToggleFavorite={toggleFavorite}
            onClear={() => {
              setQuery("");
            }}
          />
        )}
      </div>

      <ScrollToTopButton />
    </div>
  );
}
