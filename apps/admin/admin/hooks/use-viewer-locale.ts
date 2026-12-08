import { useSyncExternalStore } from "react";

interface ViewerLocale {
  locale: string;
  timeZone: string;
}

const SERVER_LOCALE: ViewerLocale = { locale: "en-US", timeZone: "UTC" };
let browserLocale: ViewerLocale | undefined;

function subscribe() {
  return () => undefined;
}

function getSnapshot(): ViewerLocale {
  browserLocale ??= {
    locale: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  return browserLocale;
}

function getServerSnapshot(): ViewerLocale {
  return SERVER_LOCALE;
}

export function useViewerLocale(): ViewerLocale {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
