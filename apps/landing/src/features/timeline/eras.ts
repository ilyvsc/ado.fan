import { t } from "@/i18n";
import { getAlbums } from "@/shared/lib/content";

import { surfaces } from "../home/who-is-ado/chapters";
import { storyPhotos } from "../home/who-is-ado/data";

const kyougen = (await getAlbums()).find((album) => album.id === "kyougen");
const paper = surfaces.surface("var(--color-white)", "var(--color-ado-primary)");

export const eras = [
  {
    until: 2019,
    title: t("eraClosetTitle"),
    word: t("eraClosetWord"),
    line: t("eraClosetLine"),
    surface: paper,
    art: storyPhotos.avatar,
    bleed: true,
  },
  {
    until: 2020,
    title: t("eraDebutTitle"),
    word: t("eraDebutWord"),
    line: t("eraDebutLine"),
    surface: surfaces.night,
    art: storyPhotos.usseewa,
    bleed: false,
  },
  {
    until: 2022,
    title: t("eraKyougenTitle"),
    word: t("eraKyougenWord"),
    line: t("eraKyougenLine"),
    surface: surfaces.teal,
    art: kyougen
      ? { src: kyougen.coverArt, width: 640, height: 640 }
      : storyPhotos.filmRed,
    bleed: false,
  },
  {
    until: 2024,
    title: t("eraZanmuTitle"),
    word: t("eraZanmuWord"),
    line: t("eraZanmuLine"),
    surface: paper,
    art: storyPhotos.zanmu,
    bleed: false,
  },
  {
    until: Number.POSITIVE_INFINITY,
    title: t("eraWorldTitle"),
    word: t("eraWorldWord"),
    line: t("eraWorldLine"),
    surface: surfaces.night,
    art: storyPhotos.mars,
    bleed: true,
  },
];
