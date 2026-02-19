import * as React from "react";
import {
  ColumnDef,
  SortingState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  flexRender,
} from "@tanstack/react-table";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { DataTableToolbar } from "./DataTableToolbar";

export function DataTable<TData>({
  data,
  columns,
  title,
  initialPageSize = 10,
  searchPlaceholder,
  rightToolbar,
}: {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  title?: string;
  initialPageSize?: number;
  searchPlaceholder?: string;
  rightToolbar?: React.ReactNode;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState("");

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
      {title && <div className="text-lg font-semibold mb-4">{title}</div>}

      <DataTableToolbar
        value={globalFilter ?? ""}
        onChange={setGlobalFilter}
        onReset={() => setGlobalFilter("")}
        rightSlot={rightToolbar}
        placeholder={searchPlaceholder ?? "Rechercher..."}
      />

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const canSort = h.column.getCanSort();
                  const sorted = h.column.getIsSorted();
                  return (
                    <th
                      key={h.id}
                      className={cn(
                        "text-left py-3 px-2 font-semibold text-slate-700 whitespace-nowrap",
                        canSort && "cursor-pointer select-none"
                      )}
                      onClick={canSort ? h.column.getToggleSortingHandler() : undefined}
                    >
                      <div className="flex items-center gap-2">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {sorted === "asc" && <span className="text-xs">▲</span>}
                        {sorted === "desc" && <span className="text-xs">▼</span>}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td className="py-6 px-2 text-slate-500" colSpan={table.getAllColumns().length}>
                  Aucun résultat.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id} className="py-3 px-2 align-top">
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="text-xs text-slate-500">
          Page {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()}>
            {"<<"}
          </Button>
          <Button variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Précédent
          </Button>
          <Button variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Suivant
          </Button>
          <Button variant="outline" onClick={() => table.setPageIndex(table.getPageCount() - 1)} disabled={!table.getCanNextPage()}>
            {">>"}
          </Button>
        </div>
      </div>
    </div>
  );
}
