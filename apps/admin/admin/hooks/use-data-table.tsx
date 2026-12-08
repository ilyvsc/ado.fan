"use client";

import type { CrudFilter } from "@refinedev/core";
import type {
  ColumnDef,
  ColumnSizingState,
  ExpandedState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";

import {
  getCoreRowModel,
  getExpandedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

import type { ActiveFilterValue, ActiveFilters, FilterDef } from "@/admin/types/filters";

import { filtersToCrud } from "@/admin/lib/filters";
import { Checkbox } from "@/components/ui/checkbox";

import { useDebouncedValue } from "./use-debounced-value";
import { useTablePreferences } from "./use-table-preferences";

const NO_ROWS: Array<never> = [];

function SelectColumn<TData>(): ColumnDef<TData> {
  return {
    id: "select",
    enableResizing: false,
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        onCheckedChange={(v) => {
          table.toggleAllPageRowsSelected(!!v);
        }}
        aria-label="Select all"
        className="border-foreground/20 text-ado-primary-foreground data-[state=checked]:bg-ado-primary"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(v) => {
          row.toggleSelected(!!v);
        }}
        aria-label="Select row"
        onClick={(e) => {
          e.stopPropagation();
        }}
        className="border-foreground/20 text-ado-primary-foreground data-[state=checked]:bg-ado-primary"
      />
    ),
  };
}

interface UseAdminTableOptions<TData> {
  tableId: string;
  columns: Array<ColumnDef<TData>>;
  filters?: Array<FilterDef> | undefined;
  defaultVisibility?: VisibilityState | undefined;
  pageSize?: number | undefined;
  getSubRows?: ((row: TData) => Array<TData> | undefined) | undefined;
}

export function useAdminTable<TData>({
  tableId,
  columns,
  filters: filterDefs = [],
  defaultVisibility = {},
  pageSize = 20,
  getSubRows,
}: UseAdminTableOptions<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearchRaw] = useState("");
  const [current, setCurrent] = useState(1);
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({});
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});

  const setSearch = useCallback((value: string) => {
    setSearchRaw(value);
    setCurrent(1);
  }, []);

  const setFilter = useCallback((id: string, value: ActiveFilterValue) => {
    setActiveFilters((prev) => {
      const next = { ...prev };
      if (value === null) {
        Reflect.deleteProperty(next, id);
      } else {
        next[id] = value;
      }
      return next;
    });
    setCurrent(1);
  }, []);

  const clearFilters = useCallback(() => {
    setActiveFilters({});
    setCurrent(1);
  }, []);

  const allColumns = useMemo<Array<ColumnDef<TData>>>(
    () => [SelectColumn<TData>(), ...columns],
    [columns],
  );

  const defaultOrder = useMemo(
    () =>
      allColumns.map((c) => {
        if (c.id) {
          return c.id;
        }
        return "accessorKey" in c ? String(c.accessorKey) : "";
      }),
    [allColumns],
  );

  const {
    columnVisibility,
    setColumnVisibility,
    columnOrder,
    setColumnOrder,
    resetPreferences,
  } = useTablePreferences(tableId, defaultVisibility, defaultOrder);

  const refineSorters = useMemo(
    () =>
      sorting.map((s) => ({
        field: s.id,
        order: s.desc ? ("desc" as const) : ("asc" as const),
      })),
    [sorting],
  );

  // React Compiler safely skips memoizing this hook (v8 builder API).
  // No stale UI since nothing here is memoized downstream.
  // Real fix is the v9 @tanstack/react-table.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable<TData>({
    data: NO_ROWS,
    columns: allColumns,
    state: { sorting, columnVisibility, columnSizing, columnOrder, expanded },
    onSortingChange: (updater) => {
      setSorting(updater);
      setCurrent(1);
    },
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onExpandedChange: setExpanded,
    ...(getSubRows && { getSubRows }),
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    manualSorting: true,
    manualPagination: true,
  });

  const debouncedSearch = useDebouncedValue(search, 300);

  const refineFilters = useMemo(() => {
    const filters: Array<CrudFilter> = [];
    if (debouncedSearch) {
      filters.push({
        field: "q",
        operator: "contains",
        value: debouncedSearch,
      });
    }
    if (filterDefs.length > 0) {
      filters.push(...filtersToCrud(filterDefs, activeFilters));
    }
    return filters;
  }, [debouncedSearch, filterDefs, activeFilters]);

  return {
    table,
    refineSorters,
    refineFilters,
    search,
    setSearch,
    activeFilters,
    setFilter,
    clearFilters,
    current,
    setCurrent,
    pageSize,
    resetPreferences,
    columnOrder,
    setColumnOrder,
  };
}
