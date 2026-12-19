import type { SongListItem } from "@/types/song";

import { plural, t } from "@/i18n";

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
    const heading = plural(results.length, {
      one: t("searchResultCountOne"),
      other: t("searchResultCountOther"),
    }).replace("{count}", String(results.length));
    return (
      <LyricsSongDisplay key={listKey} {...display} songs={results} heading={heading} />
    );
  }
  if (pending) {
    return null;
  }
  return (
    <div className="flex flex-col items-center gap-8 py-20 text-center">
      <p className="font-serif text-2xl font-bold wrap-anywhere md:text-3xl">
        {t("searchNoResults").replace("{query}", () => query)}
      </p>
      <button
        type="button"
        onClick={onClear}
        className="flex h-11 cursor-pointer items-center rounded-md bg-ado-primary px-6 text-sm font-medium text-ado-primary-foreground transition-opacity hover:opacity-90"
      >
        {t("searchClear")}
      </button>
    </div>
  );
}
