"use client"

import * as React from "react"
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  searchKey?: string
  searchPlaceholder?: string
  onRowClick?: (row: TData) => void
  pagination?: {
    limit: number
    offset: number
    totalCount?: number
    onPageChange: (newOffset: number) => void
  }
  actions?: React.ReactNode
  emptyMessage?: string
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  searchKey,
  searchPlaceholder = "Search...",
  onRowClick,
  pagination,
  actions,
  emptyMessage = "No records found.",
}: DataTableProps<TData, TValue>) {
  const [filterValue, setFilterValue] = React.useState("")

  const filteredData = React.useMemo(() => {
    if (!searchKey || !filterValue.trim()) return data
    const q = filterValue.toLowerCase().trim()
    return data.filter((item) => {
      const val = (item as Record<string, unknown>)[searchKey]
      if (typeof val === "string") return val.toLowerCase().includes(q)
      if (typeof val === "number") return val.toString().includes(q)
      return false
    })
  }, [data, searchKey, filterValue])

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const hasNextPage = pagination
    ? pagination.totalCount != null
      ? pagination.offset + pagination.limit < pagination.totalCount
      : data.length === pagination.limit
    : false

  const hasPrevPage = pagination ? pagination.offset > 0 : false

  return (
    <div className="space-y-4">
      {/* Top filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center space-x-2">
          {searchKey && (
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      {/* Table grid */}
      <div className="rounded-md border bg-card/60 shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="h-10 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex} className="py-3">
                      <Skeleton className="h-5 w-full max-w-[140px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    "transition-colors",
                    onRowClick && "cursor-pointer hover:bg-muted/70 active:bg-muted"
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3 text-sm">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-muted-foreground text-sm"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Bar */}
      {pagination && (
        <div className="flex items-center justify-between px-2 text-xs text-muted-foreground">
          <div>
            Showing{" "}
            <span className="font-medium text-foreground">
              {data.length === 0 ? 0 : pagination.offset + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {pagination.offset + data.length}
            </span>
            {pagination.totalCount != null && (
              <>
                {" "}
                of{" "}
                <span className="font-medium text-foreground">
                  {pagination.totalCount}
                </span>{" "}
                results
              </>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                pagination.onPageChange(
                  Math.max(0, pagination.offset - pagination.limit)
                )
              }
              disabled={!hasPrevPage || isLoading}
              className="h-8 gap-1 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                pagination.onPageChange(pagination.offset + pagination.limit)
              }
              disabled={!hasNextPage || isLoading}
              className="h-8 gap-1 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
