import { expect, test } from "bun:test";

import type { Album } from "../src/types/album";
import type { Song, SongListItem } from "../src/types/song";

import {
  albumsWithSong,
  assembleAlbums,
  assembleCatalog,
  assembleSong,
  assertContentLayout,
  assertLyricsOwners,
  assertUniqueSongIds,
  recommendedSongs,
  relatedAlbumSongs,
  resolveAlbumTracks,
  timelineSongs,
  toLyricLines,
} from "../src/shared/lib/catalog";
import { albumSchema, songMetaSchema } from "../src/shared/schemas/content";

function albumWith(songIds: Array<string>) {
  return albumSchema.parse({
    id: "album",
    titleEnglish: "Album",
    releaseDate: "2022-01-26",
    type: "album",
    coverArt: "albums/album",
    tracks: songIds.map((songId, index) => ({ songId, trackNumber: index + 1 })),
  });
}

function listItem(id: string, releaseDate = "2020-01-01"): SongListItem {
  return {
    id,
    title: { english: id, japanese: "" },
    length: "3:00",
    releaseDate,
    coverArt: "",
  };
}

function minimalMeta(
  id: string,
  extra: { description?: string; coverArt?: string } = {},
) {
  return songMetaSchema.parse({
    id,
    title: { english: id },
    length: "3:00",
    releaseDate: "2020-01-01",
    ...extra,
  });
}

function releasedAlbum(id: string, releaseDate: string, songIds: Array<string>): Album {
  return {
    id,
    title: { english: id, japanese: "" },
    releaseDate,
    type: "album",
    coverArt: "",
    tracks: songIds.map((songId, index) => ({
      song: listItem(songId),
      trackNumber: index + 1,
    })),
  };
}

const ids = (songs: Array<SongListItem>) => songs.map((song) => song.id);

function catalogOf(count: number): Array<SongListItem> {
  return Array.from({ length: count }, (_, index) =>
    listItem(`song-${index}`, `2020-01-${String(index + 1).padStart(2, "0")}`),
  );
}

test("duplicate ids fail with both paths", () => {
  expect(() =>
    assertUniqueSongIds([
      { id: "x", source: "songs/originals/x/meta.json" },
      { id: "x", source: "songs/x/meta.json" },
    ]),
  ).toThrow('Duplicate song id "x": songs/originals/x/meta.json, songs/x/meta.json');
});

test("orphan lyrics fail with the file path", () => {
  expect(() =>
    assertLyricsOwners(new Set(["a"]), [{ songId: "b", source: "songs/b/lyrics/en.md" }]),
  ).toThrow('Lyrics file songs/b/lyrics/en.md names unknown song "b"');
});

test("album tracks naming unknown songs are dropped and reported", () => {
  const r = resolveAlbumTracks(
    albumWith(["a", "ghost"]),
    new Map([["a", listItem("a")]]),
  );
  expect(r.album.tracks.map((t) => t.song.id)).toEqual(["a"]);
  expect(r.dropped).toEqual(["ghost"]);
});

test("toLyricLines keeps section markers", () => {
  expect(toLyricLines("\n[Intro]\nline\n")).toEqual(["[Intro]", "line"]);
});

test("a song with nothing optional builds", () => {
  const s = assembleSong({
    meta: minimalMeta("zero"),
    description: undefined,
    lyrics: [],
  });
  expect(s.id).toBe("zero");
});

test("toLyricLines trims each line, keeps blank lines and ignores a blank file", () => {
  expect(toLyricLines("  a \r\n\r\n b\r\n")).toEqual(["a", "", "b"]);
  expect(toLyricLines(" \n\n")).toEqual([]);
});

test("description.md wins over the meta description", () => {
  const meta = minimalMeta("zero", { description: "from meta" });
  const song = assembleSong({ meta, description: "\nfrom file\n", lyrics: [] });
  expect(song.description).toBe("from file");
});

test("meta description is used without description.md", () => {
  const meta = minimalMeta("zero", { description: "from meta" });
  expect(assembleSong({ meta, lyrics: [] }).description).toBe("from meta");
});

test("an empty description.md hides the meta description, as the seed did", () => {
  const meta = minimalMeta("zero", { description: "from meta" });
  expect(
    assembleSong({ meta, description: "\n", lyrics: [] }).description,
  ).toBeUndefined();
});

const cover = (coverArt: string) =>
  assembleSong({ meta: minimalMeta("zero", { coverArt }), lyrics: [] }).coverArt;

test("cover art resolves to the CDN, keeps absolute URLs and stays empty", () => {
  expect(cover("/songs/zero")).toBe("https://r2.ado.fan/songs/zero.webp");
  expect(cover("https://i.scdn.co/image/a")).toBe("https://i.scdn.co/image/a");
  expect(cover("")).toBe("");
});

test("album tracks follow the track number", () => {
  const input = albumWith(["a", "b"]);
  input.tracks.reverse();
  const songs = new Map(["a", "b"].map((id) => [id, listItem(id)]));
  const { album } = resolveAlbumTracks(input, songs);
  expect(album.tracks.map((t) => [t.song.id, t.trackNumber, t.isBonusTrack])).toEqual([
    ["a", 1, false],
    ["b", 2, false],
  ]);
  expect(album.coverArt).toBe("https://r2.ado.fan/albums/album.webp");
});

test("related songs are the whole tracklist of the newest album with the song", () => {
  const albums = [
    releasedAlbum("old", "2020-01-01", ["a", "x"]),
    releasedAlbum("new", "2023-01-01", ["b", "a"]),
    releasedAlbum("other", "2024-01-01", ["z"]),
  ];
  expect(ids(relatedAlbumSongs("a", albums))).toEqual(["b", "a"]);
  expect(relatedAlbumSongs("missing", albums)).toEqual([]);
});

test("recommendations lead with the latest release and never repeat", () => {
  const songs = catalogOf(20);
  const picks = ids(recommendedSongs(songs, 6));
  expect(picks[0]).toBe("song-19");
  expect(picks).toHaveLength(6);
  expect(new Set(picks).size).toBe(6);
});

test("recommendations do not depend on input order", () => {
  const songs = catalogOf(20);
  expect(recommendedSongs(songs.toReversed(), 6)).toEqual(recommendedSongs(songs, 6));
});

test("recommendations reshuffle when a newer song is released", () => {
  const songs = catalogOf(20);
  const before = ids(recommendedSongs(songs, 6)).slice(1);
  const after = ids(recommendedSongs([...songs, listItem("fresh", "2021-01-01")], 6));
  expect(after[0]).toBe("fresh");
  expect(after.slice(1)).not.toEqual(before);
});

test("recommendations survive a tiny catalog", () => {
  expect(recommendedSongs([], 6)).toEqual([]);
  expect(ids(recommendedSongs([listItem("a")], 6))).toEqual(["a"]);
});

function released(id: string, releaseDate: string): Song {
  return assembleSong({ meta: { ...minimalMeta(id), releaseDate }, lyrics: [] });
}

test("timeline takes configured songs and this year's releases, oldest first", () => {
  const songs = [
    released("new", "2026-03-01"),
    released("skipped", "2021-05-01"),
    released("early", "2026-01-01"),
    released("picked", "2020-10-23"),
  ];
  const groups = timelineSongs(songs, ["picked", "gone"], 2026);
  expect(groups.map((g) => [g.year, ids(g.songs)])).toEqual([
    [2020, ["picked"]],
    [2026, ["early", "new"]],
  ]);
});

test("timeline is capped at the config length plus eight, dropping the newest", () => {
  const songs = Array.from({ length: 12 }, (_, index) =>
    released(`s${index}`, `2026-02-${String(index + 1).padStart(2, "0")}`),
  );
  const [group] = timelineSongs(songs, ["s0"], 2026);
  expect(group?.songs).toHaveLength(9);
  expect(group?.songs.at(-1)?.id).toBe("s8");
});

const songFile = (id: string, folder = `songs/originals/${id}`) => ({
  id: `${folder}/meta.json`,
  data: minimalMeta(id),
});

const lyricsFile = (id: string, songId: string, language: string, body = "line") => ({
  id,
  data: { songId, language, translator: undefined },
  body,
});

test("the catalog attaches files to songs by folder and sorts by title", () => {
  const catalog = assembleCatalog({
    songs: [songFile("b"), songFile("a", "songs/a")],
    descriptions: [{ id: "songs/a/description.md", body: "about a\n" }],
    lyrics: [
      lyricsFile("songs/a/lyrics/ja.md", "a", "ja"),
      lyricsFile("songs/a/lyrics/en.md", "a", "en", "[Intro]\nline"),
      lyricsFile("songs/a/lyrics/fr.md", "a", "fr", "\n"),
    ],
  });
  expect(catalog.songs.map((s) => [s.id, s.description])).toEqual([
    ["a", "about a"],
    ["b", undefined],
  ]);
  expect(catalog.lyrics.get("a")).toEqual([
    { language: "en", translator: null, lines: ["[Intro]", "line"] },
    { language: "ja", translator: null, lines: ["line"] },
  ]);
  expect(catalog.lyrics.get("b")).toBeUndefined();
});

test("the catalog rejects an empty song set", () => {
  expect(() =>
    assembleCatalog({
      songs: [],
      descriptions: [],
      lyrics: [lyricsFile("songs/a/lyrics/en.md", "a", "en")],
    }),
  ).toThrow("The catalog has no songs");
});

test("a prisma folder in the content checkout is rejected with a pointer to the deploy notes", () => {
  expect(() => assertContentLayout(["albums", "prisma", "songs"])).toThrow(
    /wrong prefix.*docs\/deploy\.md/,
  );
  expect(() => assertContentLayout(["albums", "songs"])).not.toThrow();
  expect(() => assertContentLayout([])).not.toThrow();
});

test("the catalog rejects duplicate song ids with both paths", () => {
  expect(() =>
    assembleCatalog({
      songs: [songFile("x", "songs/x"), songFile("x")],
      descriptions: [],
      lyrics: [],
    }),
  ).toThrow('Duplicate song id "x": songs/originals/x/meta.json, songs/x/meta.json');
});

test("the catalog rejects two lyrics files for one language", () => {
  expect(() =>
    assembleCatalog({
      songs: [songFile("a", "songs/a")],
      descriptions: [],
      lyrics: [
        lyricsFile("songs/a/lyrics/en.md", "a", "en"),
        lyricsFile("songs/a/lyrics/english.md", "a", "en"),
      ],
    }),
  ).toThrow('Duplicate lyrics "a/en": songs/a/lyrics/en.md, songs/a/lyrics/english.md');
});

test("the catalog rejects lyrics naming an unknown song", () => {
  expect(() =>
    assembleCatalog({
      songs: [songFile("a", "songs/a")],
      descriptions: [],
      lyrics: [lyricsFile("songs/a/lyrics/en.md", "ghost", "en")],
    }),
  ).toThrow('Lyrics file songs/a/lyrics/en.md names unknown song "ghost"');
});

test("the catalog rejects lyrics filed under another song", () => {
  expect(() =>
    assembleCatalog({
      songs: [songFile("a", "songs/a"), songFile("b", "songs/b")],
      descriptions: [],
      lyrics: [lyricsFile("songs/a/lyrics/en.md", "b", "en")],
    }),
  ).toThrow('Lyrics file songs/a/lyrics/en.md names song "b" but is not in its folder');
});

const albumFile = (id: string, data = albumWith([])) => ({ id, data });

const songsNamed = (...songIds: Array<string>) =>
  songIds.map((id) => released(id, "2020-01-01"));

test("two albums with one id fail with both paths", () => {
  expect(() =>
    assembleAlbums([albumFile("albums/uta.json"), albumFile("albums/onepiece.json")], []),
  ).toThrow('Duplicate album id "album": albums/onepiece.json, albums/uta.json');
});

test("a song listed twice on an album fails naming the album file", () => {
  const files = [albumFile("albums/x.json", albumWith(["a", "a"]))];
  expect(() => assembleAlbums(files, songsNamed("a"))).toThrow(
    'Duplicate song in albums/x.json "a": track 1, track 2',
  );
});

test("a track number used twice on an album fails naming the album file", () => {
  const data = albumWith(["a", "b"]);
  data.tracks = data.tracks.map((track) => ({ ...track, trackNumber: 1 }));
  expect(() =>
    assembleAlbums([albumFile("albums/x.json", data)], songsNamed("a", "b")),
  ).toThrow('Duplicate track number in albums/x.json "1": a, b');
});

test("dropped tracks are reported by file and not checked for repeats", () => {
  const data = albumWith(["a", "ghost", "ghost"]);
  data.tracks = data.tracks.map((track) => ({ ...track, trackNumber: 1 }));
  const { albums, warnings } = assembleAlbums(
    [albumFile("albums/x.json", data)],
    songsNamed("a"),
  );
  expect(albums[0]?.tracks.map((track) => track.song.id)).toEqual(["a"]);
  expect(warnings).toEqual([
    "albums/x.json drops tracks naming unknown songs: ghost, ghost",
  ]);
});

const datedAlbum = (id: string, releaseDate: string) =>
  albumFile(`albums/${id}.json`, { ...albumWith([]), id, releaseDate });

test("albums come newest first", () => {
  const { albums } = assembleAlbums(
    [datedAlbum("old", "2020-01-01"), datedAlbum("new", "2023-01-01")],
    [],
  );
  expect(albums.map((album) => album.id)).toEqual(["new", "old"]);
});

test("rendered description html follows the description that wins", () => {
  const meta = {
    ...minimalMeta("zero", { description: "m" }),
    descriptionHtml: "<p>m</p>",
  };
  expect(assembleSong({ meta, lyrics: [] }).descriptionHtml).toBe("<p>m</p>");
  const catalog = assembleCatalog({
    songs: [{ id: "songs/zero/meta.json", data: meta }],
    descriptions: [
      {
        id: "songs/zero/description.md",
        body: "f",
        data: { descriptionHtml: "<p>f</p>" },
      },
    ],
    lyrics: [],
  });
  expect(catalog.songs[0]?.descriptionHtml).toBe("<p>f</p>");
  expect(
    assembleSong({ meta, description: "\n", lyrics: [] }).descriptionHtml,
  ).toBeUndefined();
});

test("a song lists every album holding it, newest first", () => {
  const albums = [
    releasedAlbum("old", "2021-01-01", ["a", "b"]),
    releasedAlbum("other", "2022-01-01", ["b"]),
    releasedAlbum("new", "2023-01-01", ["a"]),
  ];
  expect(albumsWithSong("a", albums).map((album) => album.id)).toEqual(["new", "old"]);
  expect(albumsWithSong("none", albums)).toEqual([]);
});
