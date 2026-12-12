import { clsx } from "clsx";

import { t } from "@/i18n";

import { scrollWindow } from "../utils/motion";
import { LETTERS } from "../utils/sort";

export const NAV_ID = "lyrics-nav";

const GAP_PX = 16;

function scrollToLetter(letter: string): boolean {
  const target = document.getElementById(`letter-${letter}`);
  if (!target) {
    return false;
  }
  const nav = document.getElementById(NAV_ID)?.getBoundingClientRect().height ?? 0;
  scrollWindow(target.getBoundingClientRect().top + window.scrollY - nav - GAP_PX);
  return true;
}

export function AlphabetStrip({
  letters,
  onShowAll,
}: {
  letters: ReadonlySet<string>;
  onShowAll: () => void;
}) {
  function jump(letter: string) {
    if (scrollToLetter(letter)) {
      return;
    }
    onShowAll();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollToLetter(letter);
      });
    });
  }

  return (
    <nav
      aria-label={t("searchJumpToLetter")}
      className="fixed top-1/2 right-3 z-40 hidden -translate-y-1/2 flex-col gap-px sm:flex"
    >
      {LETTERS.map((letter) => {
        const active = letters.has(letter);
        return (
          <button
            key={letter}
            type="button"
            disabled={!active}
            aria-label={t("searchJumpTo").replace("{letter}", () => letter)}
            onClick={() => {
              jump(letter);
            }}
            className={clsx(
              "flex size-5 items-center justify-center rounded text-xs font-medium transition-colors",
              active
                ? "cursor-pointer text-muted-foreground hover:bg-foreground/6 hover:text-foreground"
                : "cursor-default text-muted-foreground/15",
            )}
          >
            {letter}
          </button>
        );
      })}
    </nav>
  );
}
