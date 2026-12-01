import type { ColumnDef } from '@tanstack/react-table'
import { ChevronRight } from 'lucide-react'
import { useMemo } from 'react'
import { formatInr, formatInrFull, formatNum, formatQty, titleCase } from '../../data/format'
import { groupTable } from '../../data/inventory'
import type { GroupRow } from '../../data/inventory'
import type { MaterialRow } from '../../data/types'
import { Badge } from '../ui/Controls'
import { DataTable } from '../ui/DataTable'
import { Panel } from '../ui/Panel'

export const statusTone = (s: string) => (s === 'CRITICAL_SHORTAGE' ? 'bad' : s === 'UNDERSTOCK' ? 'warn' : 'good') as 'bad' | 'warn' | 'good'

export function Breadcrumb({ plant, group, material, onNav }: { plant: string; group: string | null; material: string | null; onNav: (level: 'plant' | 'group') => void }) {
  const crumbs = [
    { label: 'All plants', onClick: () => onNav('plant'), current: false },
    { label: plant, onClick: () => onNav('plant'), current: !group },
    ...(group ? [{ label: titleCase(group), onClick: () => onNav('group'), current: !material }] : []),
    ...(material ? [{ label: material, onClick: () => {}, current: true }] : []),
  ]
  return (
    <nav aria-label="Drill-down path" className="flex flex-wrap items-center gap-1 text-sm">
      {crumbs.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight size={14} className="text-t3" aria-hidden />}
          {c.current ? <span aria-current="page" className="font-semibold text-t1">{c.label}</span> : <button type="button" onClick={c.onClick} className="inline-flex min-h-c-lg min-w-c-lg items-center justify-center rounded-sm px-1 text-accent hover:underline md:min-h-c-md">{c.label}</button>}
        </span>
      ))}
    </nav>
  )
}

export function GroupTable({ rows, onPick }: { rows: MaterialRow[]; onPick: (group: string) => void }) {
  const data = useMemo(() => groupTable(rows), [rows])
  const total = data.reduce((a, r) => a + r.valueInr, 0)
  const columns = useMemo<ColumnDef<GroupRow, any>[]>(() => [
    { id: 'group', header: 'Material group', accessorFn: (r) => r.group, cell: (c) => <span className="font-medium text-accent">{titleCase(c.row.original.group)}</span> },
    { id: 'uom', header: 'Unit', accessorFn: (r) => r.uom },
    { id: 'materials', header: 'Materials', accessorFn: (r) => r.materials, meta: { numeric: true } },
    { id: 'qty', header: 'Quantity', accessorFn: (r) => r.qty, meta: { numeric: true }, cell: (c) => formatQty(c.row.original.qty, c.row.original.uom) },
    { id: 'value', header: 'Value', accessorFn: (r) => r.valueInr, meta: { numeric: true }, cell: (c) => <span title={formatInrFull(c.row.original.valueInr)}>{formatInr(c.row.original.valueInr)}</span> },
    { id: 'share', header: 'Share of value', accessorFn: (r) => r.valueInr, meta: { numeric: true }, cell: (c) => `${formatNum(total ? (c.row.original.valueInr / total) * 100 : 0)}%` },
  ], [total])
  return <DataTable data={data} columns={columns} caption="Material groups" onRowClick={(r) => onPick(r.group)} rowLabel={(r) => `Drill down into material group ${titleCase(r.group)}`} initialSort={[{ id: 'value', desc: true }]} />
}

export function MaterialTable({ rows, onPick }: { rows: MaterialRow[]; onPick: (id: string) => void }) {
  const columns = useMemo<ColumnDef<MaterialRow, any>[]>(() => [
    { id: 'id', header: 'Material', accessorFn: (r) => r.materialId, cell: (c) => <span className="num font-medium text-accent">{c.row.original.materialId}</span> },
    { id: 'desc', header: 'Description', accessorFn: (r) => r.description },
    { id: 'crit', header: 'Criticality', accessorFn: (r) => r.criticality, cell: (c) => <Badge tone={c.row.original.criticality === 'VITAL' ? 'bad' : c.row.original.criticality === 'ESSENTIAL' ? 'warn' : 'neutral'}>{titleCase(c.row.original.criticality)}</Badge> },
    { id: 'abc', header: 'ABC/XYZ', accessorFn: (r) => `${r.abcClass}${r.xyzClass}` },
    { id: 'status', header: 'Status', accessorFn: (r) => r.inventoryStatus, cell: (c) => <Badge tone={statusTone(c.row.original.inventoryStatus)}>{titleCase(c.row.original.inventoryStatus)}</Badge> },
    { id: 'qty', header: 'Quantity', accessorFn: (r) => r.availableQty, meta: { numeric: true }, cell: (c) => formatQty(c.row.original.availableQty, c.row.original.uom) },
    { id: 'doh', header: 'Days on hand', accessorFn: (r) => r.daysOnHand, meta: { numeric: true }, cell: (c) => formatNum(c.row.original.daysOnHand) },
    { id: 'value', header: 'Value', accessorFn: (r) => r.valueInr, meta: { numeric: true }, cell: (c) => <span title={formatInrFull(c.row.original.valueInr)}>{formatInr(c.row.original.valueInr)}</span> },
  ], [])
  return <DataTable data={rows} columns={columns} caption="Materials" onRowClick={(r) => onPick(r.materialId)} rowLabel={(r) => `Open material ${r.materialId}, ${r.description}`} initialSort={[{ id: 'value', desc: true }]} />
}

export function DrillPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return <Panel title={title}>{children}</Panel>
}
