import type { AlbumInput, LyricsFrontmatter, SongMeta } from "@/shared/schemas/content";
import type { Album } from "@/types/album";
import type { LyricsEntry } from "@/types/lyrics";
import type { Song, SongListItem } from "@/types/song";
import type { TimelineGroups } from "@/types/timeline";

import { assetUrl } from "./assets";

const TIMELINE_EXTRA_SONGS = 8;

type RenderedSongMeta = SongMeta & { descriptionHtml?: string | undefined };

interface Sourced {
  source: string;
}

interface ContentFile<Data> {
  id: string;
  data: Data;
  body?: string;
}

export interface Catalog {
  songs: Array<Song>;
  lyrics: Map<string, Array<LyricsEntry>>;
}

export interface ResolvedAlbum {
  album: Album;
  dropped: Array<string>;
}

export interface AlbumCatalog {
  albums: Array<Album>;
  warnings: Array<string>;
}

const titles = new Intl.Collator("en");

const byPath = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);

const folderOf = (path: string) => path.slice(0, path.lastIndexOf("/"));

const releaseYear = (song: SongListItem) => Number(song.releaseDate.slice(0, 4));

export function byTitle(a: SongListItem, b: SongListItem): number {
  return (
    titles.compare(a.title.english, b.title.english) ||
    titles.compare(a.title.japanese, b.title.japanese)
  );
}

function assertUnique(kind: string, entries: Array<Sourced & { key: string }>): void {
  const sources = new Map<string, Array<string>>();
  for (const { key, source } of entries) {
    sources.set(key, [...(sources.get(key) ?? []), source]);
  }
  for (const [key, found] of sources) {
    if (found.length > 1) {
      throw new Error(`Duplicate ${kind} "${key}": ${found.join(", ")}`);
    }
  }
}

export function assertUniqueSongIds(entries: Array<Sourced & { id: string }>): void {
  assertUnique(
    "song id",
    entries.map(({ id, source }) => ({ key: id, source })),
  );
}

export function assertLyricsOwners(
  songIds: ReadonlySet<string>,
  lyrics: Array<Sourced & { songId: string }>,
): void {
  for (const { songId, source } of lyrics) {
    if (!songIds.has(songId)) {
      throw new Error(`Lyrics file ${source} names unknown song "${songId}"`);
    }
  }
}

export function toLyricLines(body: string): Array<string> {
  const text = body.trim();
  return text ? text.split("\n").map((line) => line.trim()) : [];
}

export function assembleSong({
  meta,
  description,
  descriptionHtml,
}: {
  meta: RenderedSongMeta;
  description?: string | undefined;
  descriptionHtml?: string | undefined;
  lyrics: Array<LyricsEntry>;
}): Song {
  const fromFile = description !== undefined;
  return {
    ...meta,
    coverArt: assetUrl(meta.coverArt ?? ""),
    description: fromFile ? description.trim() || undefined : meta.description,
    descriptionHtml: fromFile ? descriptionHtml : meta.descriptionHtml,
  };
}

export function assertContentLayout(topLevel: ReadonlyArray<string>): void {
  if (topLevel.includes("prisma")) {
    throw new Error(
      "content/prisma exists: the exporter wrote to the wrong prefix. The landing reads songs/ and albums/ at the content repo root and never reads prisma/. Fix the exporter prefix and move the files, see docs/deploy.md.",
    );
  }
}

export function assembleCatalog(files: {
  songs: Array<ContentFile<RenderedSongMeta>>;
  descriptions: Array<{
    id: string;
    body?: string;
    data?: { descriptionHtml?: string | undefined };
  }>;
  lyrics: Array<ContentFile<LyricsFrontmatter>>;
}): Catalog {
  if (files.songs.length === 0) {
    throw new Error(
      "The catalog has no songs. Expected content/songs/**/meta.json: the content repo is empty or uses another layout, see docs/deploy.md.",
    );
  }
  const songFiles = files.songs.toSorted(byPath);
  const lyricsFiles = files.lyrics.toSorted(byPath);
  const lyricsSources = lyricsFiles.map(({ id, data }) => ({ ...data, source: id }));

  assertUniqueSongIds(songFiles.map(({ id, data }) => ({ id: data.id, source: id })));
  assertLyricsOwners(new Set(songFiles.map(({ data }) => data.id)), lyricsSources);
  assertUnique(
    "lyrics",
    lyricsSources.map(({ songId, language, source }) => ({
      key: `${songId}/${language}`,
      source,
    })),
  );

  const songIdByFolder = new Map(songFiles.map((f) => [folderOf(f.id), f.data.id]));
  const lyrics = new Map<string, Array<LyricsEntry>>();
  for (const { id, data, body = "" } of lyricsFiles) {
    if (songIdByFolder.get(folderOf(folderOf(id))) !== data.songId) {
      throw new Error(
        `Lyrics file ${id} names song "${data.songId}" but is not in its folder`,
      );
    }
    const lines = toLyricLines(body);
    if (lines.length === 0) {
      continue;
    }
    const entry = {
      language: data.language,
      translator: data.translator ?? null,
      lines,
    };
    lyrics.set(
      data.songId,
      [...(lyrics.get(data.songId) ?? []), entry].toSorted((a, b) =>
        a.language.localeCompare(b.language),
      ),
    );
  }

  const descriptions = new Map(files.descriptions.map((f) => [folderOf(f.id), f]));
  const songs = songFiles
    .map(({ id, data }) => {
      const file = descriptions.get(folderOf(id));
      return assembleSong({
        meta: data,
        description: file && (file.body ?? ""),
        descriptionHtml: file?.data?.descriptionHtml,
        lyrics: lyrics.get(data.id) ?? [],
      });
    })
    .toSorted(byTitle);

  return { songs, lyrics };
}

export function toListItem({
  id,
  title,
  length,
  releaseDate,
  coverArt,
  themeColor,
}: SongListItem): SongListItem {
  return { id, title, length, releaseDate, coverArt, themeColor };
}

function newestFirst<T extends { id: string; releaseDate: string }>(
  items: ReadonlyArray<T>,
): Array<T> {
  return items.toSorted(
    (a, b) => b.releaseDate.localeCompare(a.releaseDate) || a.id.localeCompare(b.id),
  );
}

export function resolveAlbumTracks(
  album: AlbumInput,
  songsById: ReadonlyMap<string, SongListItem>,
): ResolvedAlbum {
  const dropped: Array<string> = [];
  const tracks: Album["tracks"] = [];
  for (const { songId, trackNumber, isBonusTrack = false } of album.tracks) {
    const song = songsById.get(songId);
    if (song) {
      tracks.push({ song, trackNumber, isBonusTrack });
    } else {
      dropped.push(songId);
    }
  }

  return {
    album: {
      id: album.id,
      title: { english: album.titleEnglish, japanese: album.titleJapanese },
      releaseDate: album.releaseDate,
      type: album.type,
      coverArt: assetUrl(album.coverArt ?? ""),
      tracks: tracks.toSorted((a, b) => a.trackNumber - b.trackNumber),
      externalLinks: album.externalLinks,
    },
    dropped,
  };
}

export function assembleAlbums(
  files: Array<ContentFile<AlbumInput>>,
  songs: Array<Song>,
): AlbumCatalog {
  const albumFiles = files.toSorted(byPath);
  assertUnique(
    "album id",
    albumFiles.map(({ id, data }) => ({ key: data.id, source: id })),
  );

  const songsById = new Map(songs.map((song) => [song.id, toListItem(song)]));
  const warnings: Array<string> = [];
  const albums = albumFiles.map(({ id, data }) => {
    const { album, dropped } = resolveAlbumTracks(data, songsById);
    assertUnique(
      `song in ${id}`,
      album.tracks.map(({ song, trackNumber }) => ({
        key: song.id,
        source: `track ${trackNumber}`,
      })),
    );
    assertUnique(
      `track number in ${id}`,
      album.tracks.map(({ song, trackNumber }) => ({
        key: String(trackNumber),
        source: song.id,
      })),
    );
    if (dropped.length > 0) {
      warnings.push(`${id} drops tracks naming unknown songs: ${dropped.join(", ")}`);
    }
    return album;
  });

  return { albums: newestFirst(albums), warnings };
}

export function albumsWithSong(songId: string, albums: Array<Album>): Array<Album> {
  return newestFirst(
    albums.filter((album) => album.tracks.some((track) => track.song.id === songId)),
  );
}

export function relatedAlbumSongs(
  songId: string,
  albums: Array<Album>,
): Array<SongListItem> {
  const [main] = albumsWithSong(songId, albums);
  return main?.tracks.map((track) => track.song) ?? [];
}

function shuffleRank(text: string): number {
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_000_007;
  }
  return hash;
}

export function recommendedSongs(
  songs: Array<SongListItem>,
  limit: number,
): Array<SongListItem> {
  const [latest, ...rest] = newestFirst(songs);
  if (!latest) {
    return [];
  }
  const rank = (song: SongListItem) => shuffleRank(`${song.id}:${latest.id}`);
  return [latest, ...rest.toSorted((a, b) => rank(a) - rank(b))].slice(0, limit);
}

export function timelineSongs(
  songs: Array<Song>,
  config: ReadonlyArray<string>,
  year: number,
): Array<TimelineGroups> {
  const featured = new Set(config);
  const selected = songs
    .filter((song) => featured.has(song.id) || releaseYear(song) === year)
    .toSorted((a, b) => a.releaseDate.localeCompare(b.releaseDate))
    .slice(0, config.length + TIMELINE_EXTRA_SONGS);

  const groups = new Map<number, Array<Song>>();
  for (const song of selected) {
    const songYear = releaseYear(song);
    groups.set(songYear, [...(groups.get(songYear) ?? []), song]);
  }
  return Array.from(groups, ([groupYear, grouped]) => ({
    year: groupYear,
    songs: grouped,
  }));
}
