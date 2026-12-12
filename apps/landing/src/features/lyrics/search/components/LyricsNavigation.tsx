import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { clsx } from "clsx";
import {
  ArrowDown01,
  ArrowDownAZ,
  ArrowDownZA,
  ArrowUp01,
  CalendarDays,
  Grid,
  Heart,
  List,
  Palette,
  Search,
  Shuffle,
  X,
} from "lucide-react";
import { useEffect, useEffectEvent, useRef } from "react";

import type { SongSortOption } from "@/types/song";

import { plural, t } from "@/i18n";

import type { ViewMode } from "./LyricsSongDisplay";

import { MAX_QUERY_LENGTH, toSort } from "../utils/filters";
import { entrance } from "../utils/motion";
import { NAV_ID } from "./AlphabetStrip";

const SORT_OPTIONS: Record<SongSortOption, { label: string; icon: LucideIcon }> = {
  az: { label: t("searchSortAz"), icon: ArrowDownAZ },
  za: { label: t("searchSortZa"), icon: ArrowDownZA },
  newest: { label: t("searchSortNewest"), icon: ArrowDown01 },
  oldest: { label: t("searchSortOldest"), icon: ArrowUp01 },
};

const VIEW_MODES: Array<{ mode: ViewMode; label: string; icon: LucideIcon }> = [
  { mode: "grid", label: t("searchViewGrid"), icon: Grid },
  { mode: "list", label: t("searchViewList"), icon: List },
];

const pill =
  "flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-foreground";
const idlePill = "text-muted-foreground hover:bg-foreground/6 hover:text-foreground";
const activePill = "bg-ado-primary/70 text-ado-primary-foreground";

function ViewModeToggle({
  viewMode,
  onViewModeChange,
  className,
}: {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className: string;
}) {
  return (
    <div
      className={clsx(
        "rounded-lg border border-foreground/8 bg-foreground/4 p-0.5",
        className,
      )}
    >
      {VIEW_MODES.map(({ mode, label, icon: Icon }) => (
        <button
          key={mode}
          type="button"
          aria-label={label}
          aria-pressed={viewMode === mode}
          onClick={() => {
            onViewModeChange(mode);
          }}
          className={clsx(
            "flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-foreground",
            viewMode === mode
              ? "bg-ado-primary text-ado-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function ThemeTrigger({ className }: { className: string }) {
  return (
    <button
      type="button"
      data-theme-open
      aria-haspopup="dialog"
      aria-controls="theme-selector"
      aria-label={t("themeOpen")}
      title={t("themeButtonTitle")}
      className={clsx(
        "size-8 cursor-pointer items-center justify-center rounded-lg border border-foreground/8 bg-foreground/4 text-foreground transition-colors hover:bg-foreground/8",
        className,
      )}
    >
      <Palette className="size-4" aria-hidden="true" />
    </button>
  );
}

function PillSelect({
  label,
  value,
  options,
  onChange,
  className,
  children,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        pill,
        "relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="flex items-center gap-1.5">
        {children}
      </span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-background text-foreground"
          >
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

function ownsKeys(element: Element | null): boolean {
  return element?.matches("input, textarea, select") ?? false;
}

export function LyricsNavigation({
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  onRandomClick,
  resultCount,
  sort,
  onSortChange,
  totalCount,
  availableYears,
  selectedYear,
  onYearChange,
  showSaved,
  onToggleSaved,
  savedCount,
}: {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onRandomClick: () => void;
  resultCount?: number | undefined;
  sort: SongSortOption;
  onSortChange: (sort: SongSortOption) => void;
  totalCount: number;
  availableYears: Array<number>;
  selectedYear: number | null;
  onYearChange: (year: number | null) => void;
  showSaved: boolean;
  onToggleSaved: () => void;
  savedCount: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const typedBeforeHydration = inputRef.current?.value;
    if (typedBeforeHydration) {
      onSearchChange(typedBeforeHydration);
    }
  }, [onSearchChange]);

  const clearSearch = useEffectEvent(() => {
    onSearchChange("");
  });
  const pickRandom = useEffectEvent(() => {
    onRandomClick();
  });

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }
      if (event.key === "Escape" && searchQuery) {
        clearSearch();
        inputRef.current?.blur();
        return;
      }
      if (ownsKeys(document.activeElement)) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "r") {
        event.preventDefault();
        pickRandom();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [searchQuery]);

  const SortIcon = SORT_OPTIONS[sort].icon;
  const years =
    selectedYear === null || availableYears.includes(selectedYear)
      ? availableYears
      : [selectedYear, ...availableYears];

  return (
    <nav
      id={NAV_ID}
      className={clsx(
        entrance,
        "sticky top-0 z-50 border-b border-foreground/5 bg-background/80 backdrop-blur-xl starting:-translate-y-2.5",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-2 py-3">
          <div className="group relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/50 transition-colors group-focus-within:text-foreground"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) => {
                onSearchChange(event.target.value);
              }}
              aria-label={t("searchLabel")}
              placeholder={t("searchPlaceholder")}
              className="h-8 w-full rounded-lg border border-foreground/8 bg-foreground/4 px-10 text-sm text-foreground transition-colors placeholder:text-muted-foreground/40 hover:border-foreground/12 focus:border-foreground/20 focus:bg-background focus:ring-2 focus:ring-ado-primary/10 md:h-10"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t("searchClear")}
                onClick={() => {
                  onSearchChange("");
                  inputRef.current?.focus();
                }}
                className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-foreground/10 px-1.5 py-0.5 font-mono text-xs text-muted-foreground/30 select-none sm:block">
                /
              </kbd>
            )}
          </div>

          <div className="flex items-center gap-1 sm:hidden">
            <ViewModeToggle
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
              className="flex"
            />
            <ThemeTrigger className="flex" />
          </div>
        </div>

        <div className="flex items-center justify-center border-t border-foreground/5 py-2 lg:justify-between">
          <div className="hidden items-center md:flex">
            {resultCount === undefined ? (
              <span className="text-xs font-medium tracking-widest text-foreground/25 uppercase">
                {t("searchCatalogCount").replace("{count}", String(totalCount))}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                {plural(resultCount, {
                  one: t("searchResultCountOne"),
                  other: t("searchResultCountOther"),
                }).replace("{count}", String(resultCount))}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              aria-pressed={showSaved}
              onClick={onToggleSaved}
              className={clsx(pill, showSaved ? activePill : idlePill)}
            >
              <Heart
                className={clsx("size-3.5", showSaved && "fill-ado-primary-foreground")}
                aria-hidden="true"
              />
              <span>{t("songSaved")}</span>
              {savedCount > 0 && (
                <span
                  className={clsx(
                    "rounded-full px-2 py-0.5 text-xs",
                    showSaved
                      ? "bg-ado-primary"
                      : "bg-foreground/8 text-muted-foreground",
                  )}
                >
                  {savedCount}
                </span>
              )}
            </button>

            <PillSelect
              label={t("searchYearFilter")}
              value={selectedYear === null ? "" : String(selectedYear)}
              options={[
                { value: "", label: t("searchAllYears") },
                ...years.map((year) => ({ value: String(year), label: String(year) })),
              ]}
              onChange={(value) => {
                onYearChange(value ? Number(value) : null);
              }}
              className={selectedYear === null ? idlePill : activePill}
            >
              <CalendarDays className="size-3.5" />
              <span>{t("searchYear")}</span>
              {selectedYear !== null && (
                <>
                  <span className="size-1 rounded-full bg-ado-primary-foreground" />
                  <span>{selectedYear}</span>
                </>
              )}
            </PillSelect>

            <PillSelect
              label={t("searchSortOrder")}
              value={sort}
              options={Object.entries(SORT_OPTIONS).map(([value, { label }]) => ({
                value,
                label,
              }))}
              onChange={(value) => {
                onSortChange(toSort(value));
              }}
              className={idlePill}
            >
              <SortIcon className="size-3.5" />
              <span>{SORT_OPTIONS[sort].label}</span>
            </PillSelect>

            <button
              type="button"
              onClick={onRandomClick}
              aria-label={t("searchRandomLabel")}
              className={clsx(pill, idlePill)}
            >
              <Shuffle className="size-3.5" aria-hidden="true" />
              <span>{t("searchRandom")}</span>
            </button>

            <div className="hidden h-4 w-px bg-foreground/10 sm:block" />

            <ViewModeToggle
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
              className="hidden sm:flex"
            />
            <ThemeTrigger className="hidden sm:flex" />
          </div>
        </div>
      </div>
    </nav>
  );
}
