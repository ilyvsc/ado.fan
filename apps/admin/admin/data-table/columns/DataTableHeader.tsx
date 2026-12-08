"use client";

import type { Header } from "@tanstack/react-table";
import type { ReactNode } from "react";

import { flexRender } from "@tanstack/react-table";
import { ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { isString } from "@/lib/guards";
import { cn } from "@/lib/utils";

export function SortableHeader({
  column,
  children,
}: {
  column: {
    toggleSorting: (asc: boolean) => void;
    getIsSorted: () => false | "asc" | "desc";
  };
  children: ReactNode;
}) {
  const sorted = column.getIsSorted();
  return (
    <button
      type="button"
      onClick={() => {
        column.toggleSorting(sorted === "asc");
      }}
      className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      {children}
      {sorted === "asc" ? (
        <ChevronUp className="size-3" />
      ) : sorted === "desc" ? (
        <ChevronDown className="size-3" />
      ) : (
        <ArrowUpDown className="size-3 opacity-50" />
      )}
    </button>
  );
}

function HeaderContent<TData>({ header }: { header: Header<TData, unknown> }) {
  if (header.isPlaceholder) {
    return null;
  }

  const { header: headerDef } = header.column.columnDef;

  if (!isString(headerDef)) {
    return flexRender(headerDef, header.getContext());
  }

  if (header.column.columnDef.enableSorting !== false) {
    return <SortableHeader column={header.column}>{headerDef}</SortableHeader>;
  }

  return headerDef;
}

const RESIZE_KEY_STEP = new Map([
  ["ArrowLeft", -16],
  ["ArrowRight", 16],
]);
const MIN_COLUMN_SIZE = 20;

function ResizeHandle<TData>({ header }: { header: Header<TData, unknown> }) {
  const startResize = header.getResizeHandler();
  const { column } = header;
  const label = isString(column.columnDef.header) ? column.columnDef.header : column.id;

  function resizeByKey(event: React.KeyboardEvent) {
    const step = RESIZE_KEY_STEP.get(event.key);
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const minSize = column.columnDef.minSize ?? MIN_COLUMN_SIZE;
    header.getContext().table.setColumnSizing((sizes) => ({
      ...sizes,
      [column.id]: Math.max(minSize, header.getSize() + step),
    }));
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label}`}
      aria-valuenow={header.getSize()}
      tabIndex={0}
      onMouseDown={startResize}
      onTouchStart={startResize}
      onKeyDown={resizeByKey}
      className="group/resize absolute top-0 -right-1.5 z-10 flex h-full w-3 cursor-col-resize touch-none items-center justify-center outline-none select-none"
    >
      <div
        className={cn(
          "h-4 w-px transition-colors group-hover/resize:bg-ado-primary group-focus-visible/resize:bg-ado-primary",
          column.getIsResizing() ? "bg-ado-primary" : "bg-foreground/8",
        )}
      />
    </div>
  );
}

export function DataTableHeader<TData>({ header }: { header: Header<TData, unknown> }) {
  return (
    <TableHead
      style={
        header.column.getCanResize() ? { minWidth: `${header.getSize()}px` } : undefined
      }
      className={cn(
        "relative h-9 text-xs font-medium text-muted-foreground",
        !header.column.getCanResize() &&
          "after:absolute after:top-1/2 after:right-0 after:h-4 after:w-px after:-translate-y-1/2 after:bg-foreground/8 first:after:hidden last:after:hidden",
      )}
    >
      <HeaderContent header={header} />
      {header.column.getCanResize() && <ResizeHandle header={header} />}
    </TableHead>
  );
}
