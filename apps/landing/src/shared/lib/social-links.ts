import type { ComponentType } from "react";

import {
  SiApplemusic,
  SiDiscord,
  SiInstagram,
  SiLine,
  SiNiconico,
  SiReddit,
  SiSpotify,
  SiTiktok,
  SiX,
  SiYoutube,
  SiYoutubemusic,
} from "@icons-pack/react-simple-icons";
import { BadgeJapaneseYen, CircleQuestionMark, Cloud, Disc3, Music4 } from "lucide-react";

import type { en } from "@/i18n/ui/en";

type CopyKey = keyof typeof en;

export interface SocialLink {
  name: string;
  url: string;
  icon: ComponentType<{ className?: string }>;
  description: CopyKey;
}

export type CategoryId =
  | "social-media"
  | "official-links"
  | "music-platforms"
  | "fan-communities";

export interface Category {
  id: CategoryId;
  label: CopyKey;
  description: CopyKey;
  data: Array<SocialLink>;
}

export const categories: Array<Category> = [
  {
    id: "social-media",
    label: "categorySocialMedia",
    description: "categorySocialMediaDescription",
    data: [
      {
        name: "@ado_staff",
        url: "https://x.com/ado_staff",
        icon: SiX,
        description: "linkAdoStaff",
      },
      {
        name: "@ado1024imokenp",
        url: "https://x.com/ado1024imokenp",
        icon: SiX,
        description: "linkAdoPersonal",
      },
      {
        name: "Instagram",
        url: "https://www.instagram.com/ado_staff_official/",
        icon: SiInstagram,
        description: "linkInstagram",
      },
      {
        name: "NicoNico",
        url: "https://www.nicovideo.jp/user/39170211",
        icon: SiNiconico,
        description: "linkNiconico",
      },
      {
        name: "Tiktok",
        url: "https://www.tiktok.com/@ado1024osenbei",
        icon: SiTiktok,
        description: "linkTiktok",
      },
      {
        name: "YouTube",
        url: "https://www.youtube.com/@Ado1024",
        icon: SiYoutube,
        description: "linkYoutube",
      },
      {
        name: "LINE",
        url: "https://page.line.me/691gfnft",
        icon: SiLine,
        description: "linkLine",
      },
    ],
  },
  {
    id: "official-links",
    label: "categoryOfficialLinks",
    description: "categoryOfficialLinksDescription",
    data: [
      {
        name: "Ado Official Music Shop",
        url: "https://ado-shop.com/",
        icon: Music4,
        description: "linkMusicShop",
      },
      {
        name: "Ado Official Shop",
        url: "https://ado-officialshop-friedpotato.com",
        icon: BadgeJapaneseYen,
        description: "linkOfficialShop",
      },
      {
        name: "Cloud Nine Profile",
        url: "https://cloud9pro.co.jp/artist/profile/ado/",
        icon: Cloud,
        description: "linkCloudNine",
      },
      {
        name: "Universal Music Japan",
        url: "https://www.universal-music.co.jp/ado/",
        icon: Disc3,
        description: "linkUniversalMusic",
      },
      {
        name: "Doki Doki Secret Base",
        url: "https://ado-dokidokihimitsukichi-daigakuimo.com",
        icon: CircleQuestionMark,
        description: "linkDokiDoki",
      },
    ],
  },
  {
    id: "music-platforms",
    label: "categoryMusicPlatforms",
    description: "categoryMusicPlatformsDescription",
    data: [
      {
        name: "Apple Music",
        url: "https://music.apple.com/us/artist/ado/1492604670",
        icon: SiApplemusic,
        description: "linkAppleMusic",
      },
      {
        name: "Amazon Music",
        url: "https://music.amazon.com/artists/B0010RVN6C/ado",
        icon: Music4,
        description: "linkAmazonMusic",
      },
      {
        name: "Spotify",
        url: "https://open.spotify.com/artist/6mEQK9m2krja6X1cfsAjfl",
        icon: SiSpotify,
        description: "linkSpotify",
      },
      {
        name: "YouTube Music",
        url: "https://music.youtube.com/channel/UCln9P4Qm3-EAY4aiEPmRwEA",
        icon: SiYoutubemusic,
        description: "linkYoutubeMusic",
      },
      {
        name: "AWA",
        url: "https://s.awa.fm/artist/74809ad9e993b0030087",
        icon: Music4,
        description: "linkAwa",
      },
      {
        name: "LINE Music",
        url: "https://lin.ee/B9KXQgS",
        icon: SiLine,
        description: "linkLineMusic",
      },
    ],
  },
  {
    id: "fan-communities",
    label: "categoryFanCommunities",
    description: "categoryFanCommunitiesDescription",
    data: [
      {
        name: "Reddit",
        url: "https://www.reddit.com/r/Ado/",
        icon: SiReddit,
        description: "linkReddit",
      },
      {
        name: "Discord",
        url: "https://discord.gg/ado1024",
        icon: SiDiscord,
        description: "linkDiscord",
      },
    ],
  },
];

export function linksIn(id: CategoryId): Array<SocialLink> {
  return categories.find((category) => category.id === id)?.data ?? [];
}
