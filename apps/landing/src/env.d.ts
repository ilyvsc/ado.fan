interface ImportMetaEnv {
  readonly PUBLIC_CDN_URL?: string | undefined;
}

declare namespace NodeJS {
  interface ProcessEnv {
    PUBLIC_CDN_URL?: string | undefined;
  }
}

interface DOMStringMap {
  contributor?: string | undefined;
  contributorCard?: string | undefined;
  favorite?: string | undefined;
  idle?: string | undefined;
  inactive?: string | undefined;
  label?: string | undefined;
  pinned?: string | undefined;
  reveal?: string | undefined;
  songTheme?: string | undefined;
  src?: string | undefined;
  theme?: string | undefined;
  themeMode?: string | undefined;
  themePanel?: string | undefined;
  videoSrc?: string | undefined;
  videoTitle?: string | undefined;
  yearSection?: string | undefined;
}
