import { t } from "@/i18n";
import { getContrastColor, themeStyle } from "@/shared/lib/color";
import { getSongs } from "@/shared/lib/content";

const songs = new Map((await getSongs()).map((song) => [song.id, song]));

const surface = (background: string, text: string) => ({
  "--theme-surface": background,
  "--theme-contrast": text,
});
const teal = surface("var(--color-ado-primary)", "var(--color-ado-primary-foreground)");
const night = surface("var(--color-black)", "var(--color-white)");

function songSurface(songId: string) {
  const color = songs.get(songId)?.themeColor;
  return color && themeStyle(color) ? surface(color, getContrastColor(color)) : teal;
}

export const surfaces = { teal, night, song: songSurface, surface };

export const chapters = [
  {
    year: 2017,
    title: t("storyUndergroundTitle"),
    word: t("storyUndergroundWord"),
    surface: teal,
  },
  {
    year: 2020,
    title: t("storyUsseewaTitle"),
    word: t("storyUsseewaWord"),
    surface: songSurface("usseewa"),
  },
  {
    year: 2022,
    title: t("storyWorldTitle"),
    word: t("storyWorldWord"),
    surface: songSurface("new-genesis"),
  },
  {
    year: 2024,
    title: t("storyStadiumTitle"),
    word: t("storyStadiumWord"),
    surface: songSurface("shoka"),
  },
  {
    year: 2026,
    title: t("storyNowTitle"),
    word: t("storyNowWord"),
    surface: night,
  },
] as const;
