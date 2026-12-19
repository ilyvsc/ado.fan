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
      className="max-h-below-toolbar sticky top-32 hidden w-8 shrink-0 flex-col items-center rounded-lg border border-foreground/10 py-1 sm:flex lg:top-20"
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
              "flex min-h-0 w-6 flex-1 basis-6 items-center justify-center rounded text-xs leading-none font-semibold transition-colors",
              active
                ? "cursor-pointer hover:bg-ado-primary hover:text-ado-primary-foreground active:opacity-70"
                : "text-foreground/25 disabled:cursor-not-allowed",
            )}
          >
            {letter}
          </button>
        );
      })}
    </nav>
  );
}
