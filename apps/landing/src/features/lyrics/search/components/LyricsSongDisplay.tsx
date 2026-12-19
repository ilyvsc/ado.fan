import { clsx } from "clsx";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";

import { stagger } from "../utils/motion";
import { groupByLetter } from "../utils/sort";
import { Entrance } from "./Entrance";
import { GridCard, ListRow } from "./SongCards";

export type ViewMode = "grid" | "list";

type DisplayMode = ViewMode | "auto";

const HEADING_STAGGER_MS = 40;

const SPACING: Record<DisplayMode, { group: string; heading: string }> = {
  list: { group: "mt-2", heading: "mb-2" },
  grid: { group: "mt-8", heading: "mb-3" },
  auto: { group: "mt-2 md:mt-8", heading: "mb-2 md:mb-3" },
};

const BY_WIDTH: Array<{ view: ViewMode; className?: string }> = [
  { view: "list", className: "md:hidden" },
  { view: "grid", className: "max-md:hidden" },
];

export interface SongDisplayProps {
  viewMode: DisplayMode;
  favorites: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
}

function SongCollection({
  songs,
  start,
  view,
  className,
  favorites,
  onToggleFavorite,
}: Omit<SongDisplayProps, "viewMode"> & {
  songs: Array<SongListItem>;
  start: number;
  view: ViewMode;
  className?: string;
}) {
  const Card = view === "list" ? ListRow : GridCard;
  return (
    <div
      className={clsx(
        view === "list"
          ? "flex flex-col divide-y divide-foreground/5"
          : "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className,
      )}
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

function SongViews({
  viewMode,
  ...collection
}: SongDisplayProps & { songs: Array<SongListItem>; start: number }) {
  const views = viewMode === "auto" ? BY_WIDTH : [{ view: viewMode }];
  return views.map((shown) => (
    <SongCollection key={shown.view} {...collection} {...shown} />
  ));
}

export function LyricsSongDisplay({
  songs,
  totalCount = songs.length,
  showLetterGroups = false,
  heading,
  ...display
}: SongDisplayProps & {
  songs: Array<SongListItem>;
  totalCount?: number;
  showLetterGroups?: boolean;
  heading?: string;
}) {
  const spacing = SPACING[display.viewMode];
  const positions = new Map(songs.map((song, index) => [song.id, index]));

  return (
    <div>
      <div className="mb-4 flex items-baseline gap-3">
        <h2 className="font-serif text-2xl font-bold md:text-3xl">
          {heading ?? t("searchAllSongs")}
        </h2>
        {!heading && (
          <span className="text-sm text-foreground/60 tabular-nums">{totalCount}</span>
        )}
      </div>

      {showLetterGroups ? (
        groupByLetter(songs).map(([letter, grouped], groupIndex) => (
          <div key={letter} className={clsx(groupIndex > 0 && spacing.group)}>
            <h3
              id={`letter-${letter}`}
              className={clsx(
                "flex items-center gap-4 font-serif text-2xl font-bold transition-opacity duration-500 after:h-px after:flex-1 after:bg-foreground/10 starting:opacity-0",
                spacing.heading,
              )}
              style={stagger(groupIndex, HEADING_STAGGER_MS)}
            >
              {letter}
            </h3>
            <SongViews
              {...display}
              songs={grouped}
              start={positions.get(grouped[0]?.id ?? "") ?? 0}
            />
          </div>
        ))
      ) : (
        <SongViews {...display} songs={songs} start={0} />
      )}
    </div>
  );
}
