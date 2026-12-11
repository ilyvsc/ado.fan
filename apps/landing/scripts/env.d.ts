declare namespace NodeJS {
  interface ProcessEnv {
    CONTENT_BRANCH?: string | undefined;
    CONTENT_REPO?: string | undefined;
    CONTENT_TOKEN?: string | undefined;
  }
}
