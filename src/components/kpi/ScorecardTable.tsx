import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { formatKpiFull, formatKpiValue, formatMonth, titleCase } from '../../data/format'
import { kpiSeries, kpiSnapshot } from '../../data/kpi'
import type { KpiSnapshot } from '../../data/kpi'
import type { Direction, KpiCatalogEntry, Kpis } from '../../data/types'
import { Badge } from '../ui/Controls'
import { DataTable } from '../ui/DataTable'
import { Delta } from './Delta'
import { Sparkline } from './Sparkline'

export interface ScoreRow { entry: KpiCatalogEntry; snap: KpiSnapshot; spark: number[] }

export function buildScoreRows(kpis: Kpis, plant: string, month: string, from: string, to: string): ScoreRow[] {
  return kpis.catalog.map((entry) => {
    const series = kpiSeries(kpis, plant, entry.code)
    return {
      entry,
      snap: kpiSnapshot(series, month),
      spark: series.filter((s) => (!from || s.month >= from) && (!to || s.month <= to)).map((s) => s.value),
    }
  })
}

const dirLabel = (d: Direction) => (d === 'lower_is_better' ? 'Lower is better' : d === 'higher_is_better' ? 'Higher is better' : 'Neutral')

export function ScorecardTable({ rows, month, onSelect }: { rows: ScoreRow[]; month: string; onSelect: (code: string) => void }) {
  const columns = useMemo<ColumnDef<ScoreRow, any>[]>(() => [
    { id: 'label', header: 'KPI', accessorFn: (r) => r.entry.label, cell: (c) => (
      <span className="block min-w-[200px] max-w-[320px] whitespace-normal py-2"><span className="block font-medium text-t1">{c.row.original.entry.label}</span><span className="block text-xs text-t3">{c.row.original.entry.definition}</span></span>
    ) },
    { id: 'direction', header: 'Direction', accessorFn: (r) => r.entry.direction, cell: (c) => <Badge tone={c.row.original.entry.direction === 'neutral' ? 'neutral' : 'info'}>{dirLabel(c.row.original.entry.direction)}</Badge> },
    { id: 'unit', header: 'Unit', accessorFn: (r) => r.entry.uom, cell: (c) => <span className="text-t2">{c.row.original.entry.uom}</span> },
    { id: 'value', header: `${formatMonth(month)}`, accessorFn: (r) => r.snap.value ?? -Infinity, meta: { numeric: true }, cell: (c) => {
      const { entry, snap } = c.row.original
      return <span title={snap.value != null ? formatKpiFull(snap.value, entry.uom) : undefined} className="font-semibold text-t1">{snap.value != null ? formatKpiValue(snap.value, entry.uom) : 'n/a'}</span>
    } },
    { id: 'mom', header: 'vs prior month', accessorFn: (r) => r.snap.deltaPrior ?? 0, cell: (c) => <Delta change={c.row.original.snap.deltaPrior} base={c.row.original.snap.prior} direction={c.row.original.entry.direction} uom={c.row.original.entry.uom} label="" /> },
    { id: 'yoy', header: 'vs same month last year', accessorFn: (r) => r.snap.deltaYoy ?? 0, cell: (c) => <Delta change={c.row.original.snap.deltaYoy} base={c.row.original.snap.yoy} direction={c.row.original.entry.direction} uom={c.row.original.entry.uom} label="" /> },
    { id: 'trend', header: 'Trend', enableSorting: false, cell: (c) => <Sparkline values={c.row.original.spark} label={`${c.row.original.entry.label} monthly trend`} /> },
  ], [month])
  return <DataTable data={rows} columns={columns} caption="KPI scorecard: every KPI in the catalog" maxHeight="max-h-[640px]" onRowClick={(r) => onSelect(r.entry.code)} rowLabel={(r) => `Show ${r.entry.label} trend`} initialSort={[]} />
}

export { titleCase }
