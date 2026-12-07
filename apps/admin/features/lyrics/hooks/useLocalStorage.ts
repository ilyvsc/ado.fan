"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { z } from "zod";

export const storedIdsSchema = z.array(z.string());

function readStorage<T>(key: string, fallback: T, schema: z.ZodType<T>): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return schema.parse(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("storage", callback);
  };
}

export function useLocalStorage<T>(
  key: string,
  fallback: T,
  schema: z.ZodType<T>,
): [T, (updater: (prev: T) => T) => void] {
  const [stableFallback] = useState(fallback);

  const getSnapshot = useCallback(() => localStorage.getItem(key), [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const value = useMemo(() => {
    if (raw === null) {
      return stableFallback;
    }
    try {
      return schema.parse(JSON.parse(raw));
    } catch {
      return stableFallback;
    }
  }, [raw, stableFallback, schema]);

  const update = useCallback(
    (updater: (prev: T) => T) => {
      const next = updater(readStorage(key, stableFallback, schema));
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
    },
    [key, stableFallback, schema],
  );

  return [value, update];
}
