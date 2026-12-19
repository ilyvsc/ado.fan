import { t } from "@/i18n";
import { assetUrl } from "@/shared/lib/assets";

interface Photo {
  src: string;
  width: number;
  height: number;
  label?: string;
}

interface Concert {
  title: string;
  headline: string;
  hero: Photo;
  stack: Array<Photo>;
  paragraphs: Array<string>;
}

function photo(path: string, width: number, height: number): Photo {
  return { src: assetUrl(path), width, height };
}

export const storyPhotos = {
  avatar: photo("avatar/ado-chando-avatar", 1221, 1500),
  plush: photo("avatar/chando/chando-nico-nico-plush", 1903, 2047),
  usseewa: photo("songs/usseewa", 640, 640),
  filmRed: photo("albums/uta-songs-one-piece-film-red", 640, 640),
  zanmu: photo("albums/zanmu", 640, 640),
  secondLive: photo("tours/mars/ado-mars-wallpaper", 2048, 2732),
  mars: photo("tours/hibana/ado-hibana-wallpaper", 2200, 2494),
  stadium: photo("tours/shinzou/gallery/shinzou_concert_2024", 1200, 1800),
  dome: photo("tours/yodaka/ado-yodaka-promotional-banner", 2894, 4096),
};

const wishBanner = photo("tours/wish/ado-wish-promotional-banner.jpg", 1440, 1440);
const hibanaBanner = photo("tours/hibana/ado-hibana-promotional-banner", 1440, 1800);
const yodakaBanner = photo("tours/yodaka/ado-yodaka-promotional-banner", 2894, 4096);
const shinzouBanner = photo("tours/shinzou/ado-special-live-shinzou-banner", 565, 800);

const cityNames = {
  seoul: t("citySeoul"),
  newyork: t("cityNewYork"),
  paris: t("cityParis"),
  "los-angeles": t("cityLosAngeles"),
  chicago: t("cityChicago"),
  dusseldorf: t("cityDusseldorf"),
  jakarta: t("cityJakarta"),
  bangkok: t("cityBangkok"),
};

function wishCity(city: keyof typeof cityNames, height = 960): Photo {
  return {
    ...photo(`tours/wish/gallery/wish-tour-${city}-2024`, 1440, height),
    label: cityNames[city],
  };
}

export const concerts: Array<Concert> = [
  {
    title: t("concertWishTitle"),
    headline: t("concertWishHeadline"),
    hero: wishBanner,
    stack: [
      wishCity("seoul"),
      wishCity("newyork"),
      wishCity("paris"),
      wishCity("los-angeles"),
    ],
    paragraphs: [t("concertWishLaunch"), t("concertWishCities"), t("concertWishCrowds")],
  },
  {
    title: t("concertHibanaTitle"),
    headline: t("concertHibanaHeadline"),
    hero: hibanaBanner,
    stack: [hibanaBanner, wishCity("chicago"), wishCity("dusseldorf")],
    paragraphs: [
      t("concertHibanaReturn"),
      t("concertHibanaCommunity"),
      t("concertHibanaMomentum"),
    ],
  },
  {
    title: t("concertYodakaTitle"),
    headline: t("concertYodakaHeadline"),
    hero: yodakaBanner,
    stack: [yodakaBanner, wishCity("jakarta", 948), wishCity("bangkok", 830)],
    paragraphs: [
      t("concertYodakaDomes"),
      t("concertYodakaJourney"),
      t("concertYodakaMystery"),
    ],
  },
];

export const stadiumConcert = {
  title: t("concertShinzouTitle"),
  headline: t("concertShinzouHeadline"),
  logo: photo("tours/shinzou/ado-shinzou-live-logo.png", 844, 1000),
  stack: [
    shinzouBanner,
    photo("tours/shinzou/gallery/shinzou_concert_2024", 1200, 1800),
    photo("tours/shinzou/gallery/shinzou_concert_hatsune_miku_2024.jpg", 1080, 728),
  ],
  paragraphs: [
    t("concertShinzouStadium"),
    t("concertShinzouMonaLisa"),
    t("concertShinzouProduction"),
  ],
  video: assetUrl("hatsune-slow.mp4"),
};
