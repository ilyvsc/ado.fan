import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";

import type { SongDisplayProps } from "./LyricsSongDisplay";

import { AlphabetStrip } from "./AlphabetStrip";
import { HorizontalSongScroller } from "./HorizontalSongScroller";
import { LyricsSongDisplay } from "./LyricsSongDisplay";

export function BrowsePanel({
  recentSongs,
  recommended,
  songs,
  hasMore,
  sentinel,
  listKey,
  savedOnly,
  totalCount,
  showLetterGroups,
  letters,
  onShowAll,
  ...display
}: SongDisplayProps & {
  recentSongs: Array<SongListItem>;
  recommended: Array<SongListItem>;
  songs: Array<SongListItem>;
  hasMore: boolean;
  sentinel: (element: HTMLElement | null) => void;
  listKey: string;
  savedOnly: boolean;
  totalCount: number;
  showLetterGroups: boolean;
  letters: ReadonlySet<string>;
  onShowAll: () => void;
}) {
  return (
    <>
      <HorizontalSongScroller title={t("searchRecentlyViewed")} songs={recentSongs} />
      <HorizontalSongScroller title={t("searchRecommended")} songs={recommended} />

      {songs.length === 0 ? (
        <p className="py-20 text-center font-serif text-2xl font-bold md:text-3xl">
          {t(savedOnly ? "searchNoSaved" : "searchNoSongs")}
        </p>
      ) : (
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <LyricsSongDisplay
              key={listKey}
              {...display}
              songs={songs}
              totalCount={totalCount}
              showLetterGroups={showLetterGroups}
            />
            {hasMore && (
              <div ref={sentinel} className="flex min-h-20 justify-center py-8" />
            )}
          </div>
          {showLetterGroups && <AlphabetStrip letters={letters} onShowAll={onShowAll} />}
        </div>
      )}
    </>
  );
}
