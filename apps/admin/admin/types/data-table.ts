import type { ColumnDef, VisibilityState } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { ActiveFilters, FilterDef } from "./filters";

export type { FilterDef, ActiveFilterValue, ActiveFilters } from "./filters";

interface RowFilterContext {
  search: string;
  activeFilters: ActiveFilters;
}

export interface ClientTableConfig<T extends { id: string }> {
  tableId: string;
  columns: Array<ColumnDef<T>>;
  buildFilters?: (rows: Array<T>) => Array<FilterDef>;
  filter?: (row: T, ctx: RowFilterContext) => boolean;
  defaultVisibility?: VisibilityState;
  emptyMessage?: string;
  getSubRows?: ((row: T) => Array<T> | undefined) | undefined;
}

export interface BulkAction<TData> {
  label: string;
  icon: LucideIcon;
  onClick: (rows: Array<TData>, reset: () => void) => void;
  variant?: "destructive";
}

export interface ContextMenuAction<TData> {
  label: string;
  icon?: ReactNode;
  onClick: (row: TData) => void;
  destructive?: boolean;
  separator?: "before";
}

export interface ContextMenuConfig<TData extends { id: string }> {
  resource: string;
  basePath: string;
  getRowLabel?: ((row: TData) => string) | undefined;
  extraActions?: Array<ContextMenuAction<TData>> | undefined;
  deleteWarning?: string | undefined;
  onDuplicate?: ((id: string) => Promise<{ id: string }>) | undefined;
}

export interface TableConfig<TData> {
  resource: string;
  tableId?: string;
  columns: Array<ColumnDef<TData>>;
  filters?: Array<FilterDef>;
  defaultVisibility?: VisibilityState;
  pageSize?: number;
  getRowLabel?: (row: TData) => string;
  deleteWarning?: string;
  duplicate?: (id: string) => Promise<{ id: string }>;
}
