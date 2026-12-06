"use client";

import { useMemo } from "react";

import type { SongListItem } from "@/types/song";

import { HorizontalSongScroller } from "./HorizontalSongScroller";

interface RecommendedSongsProps {
  latest: Array<SongListItem>;
  random: Array<SongListItem>;
}

export function RecommendedSongs({ latest, random }: RecommendedSongsProps) {
  const songs = useMemo(() => {
    const latestIds = new Set(latest.map((s) => s.id));
    return [...latest, ...random.filter((s) => !latestIds.has(s.id))];
  }, [latest, random]);
  return <HorizontalSongScroller title="You Might Like" songs={songs} />;
}
