import { albumsWithSong } from "@/shared/lib/catalog";
import { getAlbums, getCatalog } from "@/shared/lib/content";

export async function getSongPages() {
  const [{ songs, lyrics }, albums] = await Promise.all([getCatalog(), getAlbums()]);
  return songs.map((song) => ({
    song,
    songs,
    albums: albumsWithSong(song.id, albums),
    lyrics: lyrics.get(song.id) ?? [],
  }));
}
