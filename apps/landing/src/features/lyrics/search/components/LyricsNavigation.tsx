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

import { t } from "@/i18n";
import { RosesCrown } from "@/shared/components/RosesCrown";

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
  "flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md px-1 text-sm font-medium whitespace-nowrap transition-colors max-sm:flex-col max-sm:gap-0.5 max-sm:text-xs sm:px-3";
const idlePill = "hover:bg-foreground/5 active:bg-foreground/10";
const activePill = "bg-ado-primary text-ado-primary-foreground";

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
    <div className={clsx("rounded-md bg-foreground/5", className)}>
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
            "flex size-11 cursor-pointer items-center justify-center rounded-md border transition-colors",
            viewMode === mode
              ? "border-foreground/15 bg-background"
              : "border-transparent hover:bg-foreground/5",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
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
        "size-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-foreground/5",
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
        "relative has-focus-visible:outline-2 has-focus-visible:-outline-offset-2",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex items-center gap-2 max-sm:flex-col max-sm:gap-0.5"
      >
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
  sort,
  onSortChange,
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
  sort: SongSortOption;
  onSortChange: (sort: SongSortOption) => void;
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
        "sticky top-0 z-50 border-y border-foreground/10 bg-background starting:-translate-y-2.5",
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2 sm:px-6 lg:flex-nowrap">
        <a
          href="/"
          aria-label={t("footerHome")}
          className="flex h-11 shrink-0 items-center rounded-md px-1 transition-colors hover:bg-foreground/5 sm:-ml-2 sm:px-2"
        >
          <RosesCrown className="h-4 w-auto sm:h-6" />
        </a>

        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-foreground/60"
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
            className={clsx(
              "h-11 w-full rounded-md border border-foreground/45 bg-background pl-10 text-base placeholder:text-foreground/60 focus-visible:outline-offset-0 sm:pr-12",
              searchQuery ? "pr-11" : "pr-3",
            )}
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label={t("searchClear")}
              onClick={() => {
                onSearchChange("");
                inputRef.current?.focus();
              }}
              className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-foreground/10"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-foreground/15 px-1.5 py-0.5 font-mono text-xs text-foreground/60 select-none sm:block">
              /
            </kbd>
          )}
        </div>

        <ThemeTrigger className="flex sm:hidden" />

        <div className="flex w-full items-center justify-between sm:justify-end sm:gap-1 lg:w-auto lg:border-l lg:border-foreground/10 lg:pl-2">
          <button
            type="button"
            aria-pressed={showSaved}
            onClick={onToggleSaved}
            className={clsx(pill, showSaved ? activePill : idlePill)}
          >
            <Heart
              className={clsx("size-4", showSaved && "fill-current")}
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {t("songSaved")}
              {savedCount > 0 && ` ${savedCount}`}
            </span>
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
            <CalendarDays className="size-4" />
            {selectedYear === null ? (
              <span>{t("searchYear")}</span>
            ) : (
              <span>{selectedYear}</span>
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
            <SortIcon className="size-4" />
            <span>{SORT_OPTIONS[sort].label}</span>
          </PillSelect>

          <button
            type="button"
            onClick={onRandomClick}
            aria-label={t("searchRandomLabel")}
            className={clsx(pill, idlePill)}
          >
            <Shuffle className="size-4" aria-hidden="true" />
            <span>{t("searchRandom")}</span>
          </button>

          <ViewModeToggle
            viewMode={viewMode}
            onViewModeChange={onViewModeChange}
            className="flex"
          />
          <ThemeTrigger className="hidden sm:flex" />
        </div>
      </div>
    </nav>
  );
}
