import { ChevronUp } from "lucide-react";
import { useSyncExternalStore } from "react";

import { t } from "@/i18n";

import { scrollWindow } from "../utils/motion";

const SHOW_AFTER_PX = 300;

function watchScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => {
    window.removeEventListener("scroll", onChange);
  };
}

export function ScrollToTopButton() {
  const show = useSyncExternalStore(
    watchScroll,
    () => window.scrollY > SHOW_AFTER_PX,
    () => false,
  );

  if (!show) {
    return null;
  }

  return (
    <button
      type="button"
      aria-label={t("searchScrollTop")}
      onClick={() => {
        scrollWindow(0);
      }}
      className="fixed right-6 bottom-6 z-40 flex size-9 cursor-pointer items-center justify-center rounded-full bg-foreground/10 text-muted-foreground backdrop-blur-sm transition-colors hover:bg-foreground/15 hover:text-foreground"
    >
      <ChevronUp className="size-4" aria-hidden="true" />
    </button>
  );
}
