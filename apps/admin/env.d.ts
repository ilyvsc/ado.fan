declare namespace NodeJS {
  interface ProcessEnv {
    ADMIN_DEV_BYPASS?: string | undefined;
    BETTER_AUTH_URL?: string | undefined;
    CONTENT_DIR?: string | undefined;
    CRON_SECRET?: string | undefined;
    GITHUB_CLIENT_ID?: string | undefined;
    GITHUB_CLIENT_SECRET?: string | undefined;
    GITHUB_SYNC_BASE?: string | undefined;
    GITHUB_SYNC_BRANCH?: string | undefined;
    GITHUB_SYNC_REPO?: string | undefined;
    GITHUB_SYNC_TOKEN?: string | undefined;
    NEXT_PUBLIC_CDN_URL?: string | undefined;
  }
}

interface DOMStringMap {
  connectPanel?: string | undefined;
  letterHeading?: string | undefined;
  songId?: string | undefined;
  yearSection?: string | undefined;
}
