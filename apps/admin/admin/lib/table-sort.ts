import type { SortingState } from "@tanstack/react-table";

import { isDate, isString } from "@/lib/guards";

type SortableValue = string | number | Date | null | undefined;

function isNumber(value: SortableValue): value is number {
  return Number.isFinite(value);
}

function isSortableValue(value: unknown): value is SortableValue {
  return (
    value === null ||
    value === undefined ||
    isString(value) ||
    Number.isFinite(value) ||
    isDate(value)
  );
}

function sortableValue<T extends object>(row: T, id: string): SortableValue {
  const value: unknown = Object.getOwnPropertyDescriptor(row, id)?.value;
  return isSortableValue(value) ? value : undefined;
}

function sortText(value: SortableValue): string {
  return isString(value) ? value : String(value ?? "");
}

export function sortData<T extends object>(
  data: Array<T>,
  sorting: SortingState,
): Array<T> {
  if (!sorting.length) {
    return data;
  }
  return [...data].sort((a, b) => {
    for (const { id, desc } of sorting) {
      const av = sortableValue(a, id);
      const bv = sortableValue(b, id);
      let cmp: number;
      if (isDate(av) && isDate(bv)) {
        cmp = av.getTime() - bv.getTime();
      } else if (isNumber(av) && isNumber(bv)) {
        cmp = av - bv;
      } else {
        cmp = sortText(av).localeCompare(sortText(bv));
      }
      if (cmp !== 0) {
        return desc ? -cmp : cmp;
      }
    }
    return 0;
  });
}
