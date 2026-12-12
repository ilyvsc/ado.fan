import { Music } from "lucide-react";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";

import type { SongDisplayProps } from "./LyricsSongDisplay";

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
}) {
  return (
    <>
      <HorizontalSongScroller title={t("searchRecentlyViewed")} songs={recentSongs} />
      <HorizontalSongScroller title={t("searchRecommended")} songs={recommended} />

      {songs.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-muted-foreground">
          <Music className="mb-4 size-10 opacity-20" aria-hidden="true" />
          <p className="text-sm">{t(savedOnly ? "searchNoSaved" : "searchNoSongs")}</p>
        </div>
      ) : (
        <>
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
        </>
      )}
    </>
  );
}
