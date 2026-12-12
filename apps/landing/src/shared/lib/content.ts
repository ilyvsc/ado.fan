import { getCollection } from "astro:content";

import type { Album } from "@/types/album";
import type { LyricsEntry } from "@/types/lyrics";
import type { Song } from "@/types/song";

import { assembleAlbums, assembleCatalog } from "./catalog";

export async function getCatalog() {
  const [songs, descriptions, lyrics] = await Promise.all([
    getCollection("songs"),
    getCollection("descriptions"),
    getCollection("lyrics"),
  ]);
  return assembleCatalog({ songs, descriptions, lyrics });
}

export async function getSongs(): Promise<Array<Song>> {
  const { songs } = await getCatalog();
  return songs;
}

export async function getSong(id: string): Promise<Song | undefined> {
  const songs = await getSongs();
  return songs.find((song) => song.id === id);
}

export async function getLyrics(songId: string): Promise<Array<LyricsEntry>> {
  const { lyrics } = await getCatalog();
  return lyrics.get(songId) ?? [];
}

export async function getAlbums(): Promise<Array<Album>> {
  const [entries, songs] = await Promise.all([getCollection("albums"), getSongs()]);
  const { albums, warnings } = assembleAlbums(entries, songs);
  for (const warning of warnings) {
    process.emitWarning(warning);
  }
  return albums;
}
