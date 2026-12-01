import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { formatDate, formatInr, formatInrFull, formatQty, titleCase } from '../../data/format'
import type { ReorderRow } from '../../data/types'
import { Badge } from '../ui/Controls'
import { DataTable } from '../ui/DataTable'

const PR_ORDER: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }

export function ReorderTable({ rows, uomTotals, valueTotal }: { rows: ReorderRow[]; uomTotals: Record<string, number>; valueTotal: number }) {
  const columns = useMemo<ColumnDef<ReorderRow, any>[]>(() => [
    { id: 'priority', header: 'Priority', accessorFn: (r) => PR_ORDER[r.priority] ?? 9, cell: (c) => { const p = c.row.original.priority; return <Badge tone={p === 'HIGH' ? 'bad' : p === 'MEDIUM' ? 'warn' : 'neutral'}>{titleCase(p)}</Badge> } },
    { id: 'material', header: 'Material', accessorFn: (r) => r.materialId, cell: (c) => <span className="num font-medium">{c.row.original.materialId}</span> },
    { id: 'group', header: 'Group', accessorFn: (r) => r.materialGroup, cell: (c) => titleCase(c.row.original.materialGroup) },
    { id: 'crit', header: 'Criticality', accessorFn: (r) => r.criticality, cell: (c) => titleCase(c.row.original.criticality) },
    { id: 'date', header: 'PR date', accessorFn: (r) => r.recommendedPrDate, cell: (c) => formatDate(c.row.original.recommendedPrDate) },
    { id: 'qty', header: 'Recommended qty', accessorFn: (r) => r.recommendedQty, meta: { numeric: true }, cell: (c) => formatQty(c.row.original.recommendedQty, c.row.original.uom) },
    { id: 'value', header: 'Value', accessorFn: (r) => r.estimatedValueInr, meta: { numeric: true }, cell: (c) => <span title={formatInrFull(c.row.original.estimatedValueInr)}>{formatInr(c.row.original.estimatedValueInr)}</span> },
    { id: 'avail', header: 'Available', accessorFn: (r) => r.availableQty, meta: { numeric: true }, cell: (c) => formatQty(c.row.original.availableQty, c.row.original.uom) },
    { id: 'open', header: 'Open PR / PO', accessorFn: (r) => r.openPrQty + r.openPoQty, meta: { numeric: true }, cell: (c) => `${formatQty(c.row.original.openPrQty)} / ${formatQty(c.row.original.openPoQty)}` },
    { id: 'shutdown', header: 'Shutdown', accessorFn: (r) => r.shutdownId ?? '', cell: (c) => (c.row.original.shutdownId ? <Badge tone="warn">{c.row.original.shutdownId}</Badge> : <span className="text-t3">—</span>) },
    { id: 'reason', header: 'Reason', enableSorting: false, accessorFn: (r) => r.reason, cell: (c) => (
      <details className="max-w-[320px] whitespace-normal"><summary className="inline-flex min-h-c-lg min-w-c-lg cursor-pointer items-center text-accent md:min-h-c-md">Why</summary><p className="mt-1 text-xs text-t2">{c.row.original.reason}</p></details>
    ) },
  ], [])
  const footer = (
    <tr className="bg-s2 font-semibold">
      <td className="td" colSpan={5}>Total · {rows.length} recommendations</td>
      <td className="td td-num">{Object.entries(uomTotals).map(([u, v]) => formatQty(v, u)).join(' · ') || '—'}</td>
      <td className="td td-num" title={formatInrFull(valueTotal)}>{formatInr(valueTotal)}</td>
      <td className="td" colSpan={4} />
    </tr>
  )
  return <DataTable data={rows} columns={columns} caption="Reorder recommendations" initialSort={[{ id: 'priority', desc: false }]} footer={footer} />
}
