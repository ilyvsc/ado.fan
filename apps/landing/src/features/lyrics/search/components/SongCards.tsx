import { clsx } from "clsx";
import { Heart, Music } from "lucide-react";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";
import { songPath } from "@/shared/lib/seo";

export function SongCover({
  song,
  size,
  className,
  iconClassName,
}: {
  song: SongListItem;
  size: number;
  className?: string;
  iconClassName: string;
}) {
  if (!song.coverArt) {
    return (
      <div className="flex size-full items-center justify-center">
        <Music className={iconClassName} aria-hidden="true" />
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
      <p className={clsx("line-clamp-1 text-sm font-medium text-foreground", className)}>
        {song.title.english}
      </p>
      {song.title.japanese && (
        <p lang="ja" className="line-clamp-1 font-jp-sans text-xs text-muted-foreground">
          {song.title.japanese}
        </p>
      )}
    </>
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
        "flex size-6 cursor-pointer items-center justify-center rounded-full transition-opacity",
        !saved &&
          "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
        className,
      )}
    >
      <Heart
        className={clsx(
          "size-4 text-ado-primary transition-colors",
          saved && "fill-ado-primary",
        )}
        aria-hidden="true"
      />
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
      <a href={songPath(song.id)} className="flex flex-col gap-2">
        <div className="aspect-square overflow-hidden rounded-lg bg-muted-foreground/5">
          <SongCover
            song={song}
            size={300}
            className="transition-transform duration-500 group-hover:scale-105"
            iconClassName="size-10 text-muted-foreground/30"
          />
        </div>
        <div className="flex flex-col gap-0.5 px-0.5">
          <SongTitles
            song={song}
            className="transition-colors group-hover:text-ado-primary"
          />
          <p className="text-xs text-muted-foreground/50 tabular-nums">
            {song.releaseDate.slice(0, 4)}
          </p>
        </div>
      </a>
      <FavoriteButton
        saved={saved}
        onToggle={() => {
          onToggleFavorite(song.id);
        }}
        className="absolute top-1.5 right-1.5"
      />
    </div>
  );
}

export function ListRow({ song, saved, onToggleFavorite }: CardProps) {
  return (
    <div className="group relative flex items-center gap-4 px-2 py-3 transition-colors hover:bg-foreground/3">
      <a
        href={songPath(song.id)}
        className="flex min-w-0 flex-1 items-center gap-4 after:absolute after:inset-0"
      >
        <div className="size-14 shrink-0 overflow-hidden bg-muted-foreground/10">
          <SongCover song={song} size={56} iconClassName="size-5 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <SongTitles song={song} />
        </div>
      </a>
      <div className="flex shrink-0 items-center gap-3">
        <FavoriteButton
          saved={saved}
          onToggle={() => {
            onToggleFavorite(song.id);
          }}
          className="relative z-10"
        />
        <span className="text-xs text-muted-foreground/50 tabular-nums">
          {song.releaseDate.slice(0, 4)}
        </span>
      </div>
    </div>
  );
}
