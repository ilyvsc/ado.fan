import type { SongListItem } from "@/types/song";

import { Entrance } from "./Entrance";
import { SongTile } from "./SongCards";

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
    <div className="mb-10">
      <h2 className="mb-2 font-serif text-2xl font-bold md:text-3xl">{title}</h2>

      <div className="relative">
        <div className="flex scrollbar-none gap-4 overflow-x-auto py-2">
          {songs.map((song, index) => (
            <Entrance
              key={song.id}
              index={index}
              step={STAGGER_MS}
              className="group w-36 shrink-0 md:w-40 starting:-translate-x-4"
            >
              <SongTile song={song} size={144} />
            </Entrance>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-linear-to-l from-background to-transparent" />
      </div>
    </div>
  );
}
