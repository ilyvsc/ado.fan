import { Search } from "lucide-react";

import type { SongListItem } from "@/types/song";

import { t } from "@/i18n";

import type { SongDisplayProps } from "./LyricsSongDisplay";

import { LyricsSongDisplay } from "./LyricsSongDisplay";

export function SearchResultsPanel({
  query,
  pending,
  results,
  listKey,
  onClear,
  ...display
}: SongDisplayProps & {
  query: string;
  pending: boolean;
  results: Array<SongListItem>;
  listKey: string;
  onClear: () => void;
}) {
  if (results.length > 0) {
    return <LyricsSongDisplay key={listKey} {...display} songs={results} />;
  }
  if (pending) {
    return null;
  }
  return (
    <div className="flex flex-col items-center py-20 text-muted-foreground">
      <Search className="mb-4 size-10 opacity-20" aria-hidden="true" />
      <p className="text-center text-sm wrap-anywhere">
        {t("searchNoResults").replace("{query}", () => query)}
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-3 cursor-pointer py-1 text-xs text-ado-primary hover:underline focus-visible:outline-foreground"
      >
        {t("searchClear")}
      </button>
    </div>
  );
}
