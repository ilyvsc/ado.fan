import type { SongListItem } from "@/types/song";

import { songPath } from "@/shared/lib/seo";

import { Entrance } from "./Entrance";
import { SongCover, SongTitles } from "./SongCards";

const STAGGER_MS = 50;

export function HorizontalSongScroller({
  title,
  songs,
}: {
  title: string;
  songs: Array<SongListItem>;
}) {
  if (songs.length === 0) {
    return null;
  }
  return (
    <div className="mb-8">
      <div className="mb-3">
        <h2 className="text-sm font-semibold tracking-widest text-ado-primary uppercase">
          {title}
        </h2>
      </div>

      <div className="relative">
        <div className="-mx-1 -mt-1 flex scrollbar-none gap-4 overflow-x-auto p-1">
          {songs.map((song, index) => (
            <Entrance
              key={song.id}
              index={index}
              step={STAGGER_MS}
              className="w-32 shrink-0 starting:-translate-x-4"
            >
              <a href={songPath(song.id)} className="group flex flex-col gap-2">
                <div className="aspect-square overflow-hidden rounded-lg bg-muted-foreground/5">
                  <SongCover
                    song={song}
                    size={128}
                    className="transition-transform duration-500 group-hover:scale-105"
                    iconClassName="size-8 text-muted-foreground/30"
                  />
                </div>
                <div className="flex flex-col gap-0.5 px-0.5">
                  <SongTitles
                    song={song}
                    className="transition-colors group-hover:text-ado-primary"
                  />
                </div>
              </a>
            </Entrance>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-linear-to-l from-background to-transparent" />
      </div>
    </div>
  );
}
