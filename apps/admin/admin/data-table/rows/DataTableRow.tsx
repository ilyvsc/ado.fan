"use client";

import type { Row } from "@tanstack/react-table";

import { flexRender } from "@tanstack/react-table";

import type { ContextMenuConfig } from "@/admin/types/data-table";

import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { DataTableContextMenu } from "./DataTableContextMenu";

interface DataTableRowProps<TData extends { id: string }> {
  row: Row<TData>;
  contextMenu?: ContextMenuConfig<TData> | undefined;
  onRowClick?: ((row: TData) => void) | undefined;
}

export function DataTableRow<TData extends { id: string }>({
  row,
  contextMenu,
  onRowClick,
}: DataTableRowProps<TData>) {
  const cells = row.getVisibleCells();
  const leadCellIndex = cells.findIndex((cell) => cell.column.id !== "select");

  const tableRow = (
    <TableRow
      data-state={row.getIsSelected() ? "selected" : undefined}
      className={cn(
        "group transition-colors data-[state=selected]:bg-ado-primary/10",
        row.depth > 0 && "bg-foreground/2",
        onRowClick ? "cursor-pointer" : "cursor-default",
      )}
      onClick={() => onRowClick?.(row.original)}
    >
      {cells.map((cell, index) => (
        <TableCell
          key={cell.id}
          style={
            cell.column.getCanResize()
              ? { minWidth: `${cell.column.getSize()}px` }
              : undefined
          }
          className="overflow-hidden px-4 py-2"
        >
          {index === leadCellIndex && row.depth > 0 ? (
            <div style={{ paddingLeft: row.depth * 20 }}>
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </div>
          ) : (
            flexRender(cell.column.columnDef.cell, cell.getContext())
          )}
        </TableCell>
      ))}
    </TableRow>
  );

  if (contextMenu) {
    return (
      <DataTableContextMenu
        row={row.original}
        resource={contextMenu.resource}
        basePath={contextMenu.basePath}
        getRowLabel={contextMenu.getRowLabel ?? ((r) => r.id)}
        extraActions={contextMenu.extraActions}
        deleteWarning={contextMenu.deleteWarning}
        isSelected={row.getIsSelected()}
        onSelectToggle={() => {
          row.toggleSelected();
        }}
        onDuplicate={contextMenu.onDuplicate}
      >
        {tableRow}
      </DataTableContextMenu>
    );
  }

  return tableRow;
}
