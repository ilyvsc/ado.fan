export const FAVORITES_KEY = "ado-favorites";
export const RECENT_KEY = "ado-recently-viewed";

const RECENT_LIMIT = 8;

export function readIds(raw: string | null, known?: ReadonlySet<string>): Array<string> {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const entries: Array<unknown> = Array.isArray(parsed) ? parsed : [];
    return entries.filter(
      (id): id is string => String(id) === id && (known?.has(id) ?? true),
    );
  } catch {
    return [];
  }
}

export function toggleId(ids: Array<string>, id: string): Array<string> {
  const next = new Set(ids);
  if (!next.delete(id)) {
    next.add(id);
  }
  return [...next];
}

export function pushRecent(ids: Array<string>, id: string): Array<string> {
  return [id, ...ids.filter((other) => other !== id)].slice(0, RECENT_LIMIT);
}

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function watchStorage(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
  };
}

function writeIds(key: string, update: (ids: Array<string>) => Array<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(update(readIds(readStored(key)))));
  } catch {
    return;
  }
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

export function toggleFavorite(id: string): void {
  writeIds(FAVORITES_KEY, (ids) => toggleId(ids, id));
}

export function addRecentSong(id: string): void {
  writeIds(RECENT_KEY, (ids) => pushRecent(ids, id));
}
