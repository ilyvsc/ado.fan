import { useCallback, useMemo, useState } from "react";

import type { SongListItem } from "@/types/song";

import { PAGE_SIZE, paginate } from "../utils/sort";
import { useIsMobile } from "./useIsMobile";

export function useDisplayPagination(songs: Array<SongListItem>) {
  const isMobile = useIsMobile();
  const [count, setCount] = useState(PAGE_SIZE);
  const [previous, setPrevious] = useState(songs);

  if (previous !== songs) {
    setPrevious(songs);
    setCount(PAGE_SIZE);
  }

  const { visible, hasMore } = useMemo(() => paginate(songs, count), [songs, count]);

  const sentinel = useCallback(
    (element: HTMLElement | null) => {
      if (!element) {
        return undefined;
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            observer.disconnect();
            setCount(count + PAGE_SIZE);
          }
        },
        { rootMargin: isMobile ? "150px" : "400px", threshold: 0.1 },
      );
      observer.observe(element);
      return () => {
        observer.disconnect();
      };
    },
    [count, isMobile],
  );

  const showAll = useCallback(() => {
    setCount(songs.length);
  }, [songs.length]);

  return { visible, hasMore, sentinel, showAll };
}
