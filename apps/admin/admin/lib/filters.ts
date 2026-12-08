import type { CrudFilter } from "@refinedev/core";

import { User } from "lucide-react";

import type {
  ActiveFilterValue,
  ActiveFilters,
  FilterDef,
} from "@/admin/types/data-table";

import { isNumber, isString } from "@/lib/guards";

export function isNumberRange(value: ActiveFilterValue): value is [number, number] {
  return Array.isArray(value) && value.length === 2 && value.every(isNumber);
}

export function isStringRange(value: ActiveFilterValue): value is [string, string] {
  return Array.isArray(value) && value.length === 2 && value.every(isString);
}

export function isStringList(value: ActiveFilterValue): value is Array<string> {
  return Array.isArray(value) && value.every(isString);
}

export function isFilterActive(value: ActiveFilterValue) {
  if (value === null || value === undefined) {
    return false;
  }
  if (Array.isArray(value) && value.length === 0) {
    return false;
  }
  return true;
}

export function matchesSearch(
  search: string,
  ...fields: Array<string | null | undefined>
): boolean {
  if (!search) {
    return true;
  }
  return fields.some((f) => (f ?? "").toLowerCase().includes(search));
}

export function matchesSelect(active: ActiveFilterValue, value: string): boolean {
  return !isString(active) || active === value;
}

export function matchesSelectIn(
  active: ActiveFilterValue,
  candidates: Array<string>,
): boolean {
  return !isString(active) || candidates.includes(active);
}

export function filtersToCrud(
  filters: Array<FilterDef>,
  active: ActiveFilters,
): Array<CrudFilter> {
  const result: Array<CrudFilter> = [];

  for (const def of filters) {
    const value = active[def.id];
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0)
    ) {
      continue;
    }

    switch (def.type) {
      case "search":
        result.push({ field: def.field, operator: "contains", value });
        break;
      case "select":
        result.push({ field: def.field, operator: "eq", value });
        break;
      case "multi-select":
      case "checkbox-group":
        result.push({ field: def.field, operator: "in", value });
        break;
      case "switch":
        if (value === true) {
          result.push({ field: def.field, operator: "eq", value: true });
        }
        break;
      case "year-range": {
        if (!isNumberRange(value)) {
          break;
        }
        const [min, max] = value;
        result.push(
          { field: def.field, operator: "gte", value: min },
          { field: def.field, operator: "lte", value: max },
        );
        break;
      }
      case "slider": {
        if (!isNumberRange(value)) {
          break;
        }
        const [min, max] = value;
        result.push(
          { field: def.field, operator: "gte", value: min },
          { field: def.field, operator: "lte", value: max },
        );
        break;
      }
      case "date":
        result.push({ field: def.field, operator: "eq", value });
        break;
      case "date-range": {
        if (!isStringRange(value)) {
          break;
        }
        const [from, to] = value;
        if (from) {
          result.push({ field: def.field, operator: "gte", value: from });
        }
        if (to) {
          result.push({ field: def.field, operator: "lte", value: to });
        }
        break;
      }
    }
  }

  return result;
}

export function countActiveFilters(active: ActiveFilters): number {
  return Object.values(active).filter((v) => {
    if (v === null || v === undefined || v === false || v === "") {
      return false;
    }
    if (Array.isArray(v)) {
      return v.length > 0;
    }
    return true;
  }).length;
}

export function getFilterSummary(def: FilterDef, value: ActiveFilterValue): string {
  switch (def.type) {
    case "search":
      return String(value);
    case "select":
      return def.options?.find((o) => o.value === value)?.label ?? String(value);
    case "multi-select":
    case "checkbox-group":
      return isStringList(value) ? value.join(", ") : String(value);
    case "switch":
      return value ? "Yes" : "No";
    case "year-range": {
      if (!isNumberRange(value)) {
        return String(value);
      }
      const [min, max] = value;
      return min === max ? String(min) : `${min}-${max}`;
    }
    case "slider": {
      if (!isNumberRange(value)) {
        return String(value);
      }
      const [min, max] = value;
      const unit = (def as { unit?: string }).unit ?? "";
      return `${min}${unit}-${max}${unit}`;
    }
    case "date":
      return String(value);
    case "date-range": {
      if (!isStringRange(value)) {
        return String(value);
      }
      const [from, to] = value;
      if (from && to) {
        return `${from} → ${to}`;
      }
      if (from) {
        return `from ${from}`;
      }
      return `until ${to}`;
    }
    default:
      return String(value);
  }
}

export function userSelectFilter(
  users: Array<{ id: string; name: string; image?: string | null }>,
  opts: { id?: string; label?: string } = {},
): FilterDef {
  const id = opts.id ?? "user";
  const byId = new Map<string, { value: string; label: string; image: string | null }>();
  for (const u of users) {
    if (u.id && !byId.has(u.id)) {
      byId.set(u.id, { value: u.id, label: u.name, image: u.image ?? null });
    }
  }
  return {
    id,
    label: opts.label ?? "User",
    field: id,
    type: "select",
    icon: User,
    options: [...byId.values()],
  };
}
