import { join } from "node:path";

import type { AlbumSeed, SeedFixtures } from "./seeds/load-fixtures";

import { prisma } from "./client";
import { seedWhenValid } from "./seeds/load-fixtures";

async function clearDatabase() {
  await prisma.$connect();
  console.log("🧹 Clearing database...");

  await prisma.$transaction([
    prisma.albumTrack.deleteMany(),
    prisma.lyrics.deleteMany(),
    prisma.song.deleteMany(),
    prisma.album.deleteMany(),
  ]);
}

async function seedSongs(songs: SeedFixtures["songs"]) {
  await prisma.song.createMany({ data: songs });
  console.log(`✅ Seeded ${songs.length} songs.`);
}

async function seedAlbums(albums: Array<AlbumSeed>, seededSongIds: Set<string>) {
  for (const { data, tracks } of albums) {
    await prisma.album.create({ data });

    const validTracks = tracks.filter((t) => seededSongIds.has(t.songId));

    if (validTracks.length > 0) {
      await prisma.albumTrack.createMany({
        data: validTracks.map((t) => ({
          albumId: data.id,
          songId: t.songId,
          trackNumber: t.trackNumber,
        })),
      });
    }

    console.log(
      `✅ Seeded album "${data.titleEnglish}" (${validTracks.length}/${tracks.length} tracks).`,
    );
  }
}

async function seedLyrics(lyrics: SeedFixtures["lyrics"], seededSongIds: Set<string>) {
  const validLyrics = lyrics.filter((l) => seededSongIds.has(l.songId));

  if (validLyrics.length > 0) {
    await prisma.lyrics.createMany({
      data: validLyrics.map((l) => ({
        songId: l.songId,
        language: l.language,
        translator: l.translator,
        lines: l.lines,
      })),
    });
  }

  console.log(`✅ Seeded ${validLyrics.length}/${lyrics.length} lyrics.`);
}

async function seedFixtures({ songs, albums, lyrics }: SeedFixtures) {
  const seededSongIds = new Set(songs.map((s) => s.id));

  await seedSongs(songs);
  await seedAlbums(albums, seededSongIds);
  await seedLyrics(lyrics, seededSongIds);
}

async function main() {
  const path = process.env.CONTENT_DIR ?? join(import.meta.dirname, "../../../content");

  try {
    const errors = await seedWhenValid(
      path,
      { cdnUrl: process.env.NEXT_PUBLIC_CDN_URL },
      { clear: clearDatabase, seed: seedFixtures },
    );

    if (errors.length > 0) {
      console.error(
        `\n❌ ${errors.length} fixture(s) are invalid. The database was not touched:`,
      );
      for (const error of errors) {
        console.error(`  ${error}`);
      }
      process.exit(1);
    }

    console.log("\n🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("\n❌ Database seeding failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
