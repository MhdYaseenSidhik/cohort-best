import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'

export interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T, any>[]
  initialSort?: SortingState
  onRowClick?: (row: T) => void
  /** Accessible name of the row button, e.g. "Open material group Spares". Required in practice whenever onRowClick is set. */
  rowLabel?: (row: T) => string
  caption: string
  maxHeight?: string
  footer?: React.ReactNode
}

/** TanStack Table with sortable headers, sticky header and tabular numerals. Tables here are short (<= 50 rows), so no virtualisation. */
export function DataTable<T>({ data, columns, initialSort = [], onRowClick, rowLabel, caption, maxHeight = 'max-h-[520px]', footer }: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSort)
  const table = useReactTable({ data, columns, state: { sorting }, onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel() })
  return (
    <div className={`overflow-auto rounded-md border border-line ${maxHeight}`}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted()
                const numeric = (h.column.columnDef.meta as { numeric?: boolean } | undefined)?.numeric
                return (
                  <th key={h.id} className={`th ${numeric ? 'text-right' : ''}`} aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}>
                    <button type="button" onClick={h.column.getToggleSortingHandler()} className={`inline-flex min-h-c-lg min-w-c-lg items-center gap-1 font-semibold transition-colors hover:text-t1 ${numeric ? 'flex-row-reverse justify-start' : ''}`}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {sorted === 'asc' && <ArrowUp size={12} aria-hidden />}
                      {sorted === 'desc' && <ArrowDown size={12} aria-hidden />}
                    </button>
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              className={onRowClick ? 'cursor-pointer transition-colors hover:bg-s2' : ''}
            >
              {row.getVisibleCells().map((c, i) => {
                const numeric = (c.column.columnDef.meta as { numeric?: boolean } | undefined)?.numeric
                const content = flexRender(c.column.columnDef.cell, c.getContext())
                // Clickable rows: the first cell holds a real button (native Enter and Space; its click bubbles to the row handler).
                const asButton = onRowClick && i === 0
                return (
                  <td key={c.id} className={`td ${numeric ? 'td-num' : ''} ${onRowClick ? 'td-click' : ''}`}>
                    {asButton ? (
                      <button type="button" aria-label={rowLabel ? rowLabel(row.original) : undefined} className="row-button">{content}</button>
                    ) : content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  )
}
