import { clsx } from "clsx";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";

import { stagger } from "../utils/motion";
import { groupByLetter } from "../utils/sort";
import { Entrance } from "./Entrance";
import { GridCard, ListRow } from "./SongCards";

export type ViewMode = "grid" | "list";

const HEADING_STAGGER_MS = 40;

export interface SongDisplayProps {
  viewMode: ViewMode;
  favorites: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
}

function SongCollection({
  songs,
  start,
  viewMode,
  favorites,
  onToggleFavorite,
}: SongDisplayProps & { songs: Array<SongListItem>; start: number }) {
  const Card = viewMode === "list" ? ListRow : GridCard;
  return (
    <div
      className={
        viewMode === "list"
          ? "flex flex-col divide-y divide-foreground/5"
          : "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      }
    >
      {songs.map((song, index) => (
        <div key={song.id} className="min-w-0">
          <Entrance index={start + index} className="starting:translate-y-5">
            <Card
              song={song}
              saved={favorites.has(song.id)}
              onToggleFavorite={onToggleFavorite}
            />
          </Entrance>
        </div>
      ))}
    </div>
  );
}

export function LyricsSongDisplay({
  songs,
  totalCount = songs.length,
  showLetterGroups = false,
  ...display
}: SongDisplayProps & {
  songs: Array<SongListItem>;
  totalCount?: number;
  showLetterGroups?: boolean;
}) {
  const isList = display.viewMode === "list";
  const positions = new Map(songs.map((song, index) => [song.id, index]));

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm font-semibold tracking-widest text-ado-primary uppercase">
          {t("searchAllSongs")}
        </h2>
        <span aria-hidden="true" className="size-1 rounded-full bg-muted-foreground" />
        <span className="font-mono text-sm text-muted-foreground">{totalCount}</span>
      </div>

      {showLetterGroups ? (
        groupByLetter(songs).map(([letter, grouped], groupIndex) => (
          <div
            key={letter}
            className={clsx(groupIndex > 0 && (isList ? "mt-2" : "mt-6"))}
          >
            <h3
              id={`letter-${letter}`}
              className={clsx(
                "text-xs font-bold tracking-widest text-muted-foreground/30 uppercase transition-opacity duration-500 starting:opacity-0",
                isList ? "mb-2" : "mb-3",
              )}
              style={stagger(groupIndex, HEADING_STAGGER_MS)}
            >
              {letter}
            </h3>
            <SongCollection
              {...display}
              songs={grouped}
              start={positions.get(grouped[0]?.id ?? "") ?? 0}
            />
          </div>
        ))
      ) : (
        <SongCollection {...display} songs={songs} start={0} />
      )}
    </div>
  );
}
