import { clsx } from "clsx";
import { Heart } from "lucide-react";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";
import { RosesCrown } from "@/shared/components/RosesCrown";
import { themeStyle } from "@/shared/lib/color";
import { songPath } from "@/shared/lib/seo";

export function SongCover({
  song,
  size,
  className,
}: {
  song: SongListItem;
  size: number;
  className?: string;
}) {
  if (!song.coverArt) {
    const theme = themeStyle(song.themeColor);
    return (
      <div
        aria-hidden="true"
        style={theme}
        className={clsx(
          "flex size-full items-center justify-center",
          theme
            ? "bg-(--theme-surface) text-(--theme-contrast)"
            : "bg-ado-primary/10 text-foreground/50",
        )}
      >
        <RosesCrown className={clsx("h-auto w-3/4", className)} />
      </div>
    );
  }
  return (
    <img
      src={song.coverArt}
      alt={song.title.english}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={clsx("size-full object-cover", className)}
    />
  );
}

export function SongTitles({
  song,
  className,
}: {
  song: SongListItem;
  className?: string;
}) {
  return (
    <>
      <p className={clsx("line-clamp-1 font-serif text-lg font-bold", className)}>
        {song.title.english}
      </p>
      {song.title.japanese && (
        <p lang="ja" className="line-clamp-1 font-jp-sans text-xs text-foreground/65">
          {song.title.japanese}
        </p>
      )}
    </>
  );
}

export function SongTile({
  song,
  size,
  showYear = false,
}: {
  song: SongListItem;
  size: number;
  showYear?: boolean;
}) {
  return (
    <a
      href={songPath(song.id)}
      className="flex flex-col gap-2 rounded-lg focus-visible:-outline-offset-2"
    >
      <div className="relative aspect-square overflow-hidden rounded-lg after:pointer-events-none after:absolute after:inset-0 after:rounded-lg after:inset-ring after:inset-ring-foreground/10 group-hover:after:inset-ring-foreground/30">
        <SongCover
          song={song}
          size={size}
          className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-0.5 px-0.5">
        <SongTitles song={song} />
        {showYear && (
          <p className="text-xs text-foreground/65 tabular-nums">
            {song.releaseDate.slice(0, 4)}
          </p>
        )}
      </div>
    </a>
  );
}

function FavoriteButton({
  saved,
  onToggle,
  className,
}: {
  saved: boolean;
  onToggle: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      aria-label={t(saved ? "favoriteRemove" : "favoriteAdd")}
      onClick={onToggle}
      className={clsx(
        "flex size-11 cursor-pointer items-center justify-center rounded-md transition-opacity",
        !saved &&
          "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
        className,
      )}
    >
      <Heart className={clsx("size-5", saved && "fill-current")} aria-hidden="true" />
    </button>
  );
}

interface CardProps {
  song: SongListItem;
  saved: boolean;
  onToggleFavorite: (id: string) => void;
}

export function GridCard({ song, saved, onToggleFavorite }: CardProps) {
  return (
    <div className="group relative">
      <SongTile song={song} size={300} showYear />
      <FavoriteButton
        saved={saved}
        onToggle={() => {
          onToggleFavorite(song.id);
        }}
        className={clsx(
          "absolute top-2 right-2",
          saved ? "bg-ado-primary text-ado-primary-foreground" : "bg-background/90",
        )}
      />
    </div>
  );
}

export function ListRow({ song, saved, onToggleFavorite }: CardProps) {
  return (
    <div className="group relative flex items-center gap-4 rounded-lg p-2 transition-colors hover:bg-foreground/5 has-focus-visible:bg-foreground/5">
      <a
        href={songPath(song.id)}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-md after:absolute after:inset-0"
      >
        <div className="size-14 shrink-0 overflow-hidden rounded-md">
          <SongCover song={song} size={56} />
        </div>
        <div className="min-w-0 flex-1">
          <SongTitles song={song} />
        </div>
      </a>
      <div className="flex shrink-0 items-center gap-2">
        <FavoriteButton
          saved={saved}
          onToggle={() => {
            onToggleFavorite(song.id);
          }}
          className="relative z-10"
        />
        <span className="text-sm text-foreground/65 tabular-nums">
          {song.releaseDate.slice(0, 4)}
        </span>
      </div>
    </div>
  );
}
