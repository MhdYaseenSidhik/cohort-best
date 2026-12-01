import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { formatDate, formatNum, formatQty, titleCase } from '../../data/format'
import { horizonEnd, horizonLabel, horizonTotalsByUom, totalsBy } from '../../data/forecast'
import type { TotalsDim, TotalsRow } from '../../data/forecast'
import type { Forecast } from '../../data/types'
import { DataTable } from '../ui/DataTable'
import { Panel, Stat } from '../ui/Panel'

/** One tile per unit: the published totals rows for the chosen horizon, never a day times n and never added across units. */
export function HorizonTiles({ fc, days }: { fc: Forecast; days: number }) {
  const t = horizonTotalsByUom(fc.totals, days)
  const from = fc.forecastFrom ?? ''
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {Object.entries(t).sort().map(([u, v]) => (
        <Stat key={u} label={`${horizonLabel(days)} · ${days} days · ${u}`} value={formatQty(v, u)} hint={`${formatDate(from)} to ${formatDate(horizonEnd(from, days))}`} title={`${formatNum(v, 3)} ${u}`} />
      ))}
    </div>
  )
}

const DIMS: { dim: TotalsDim; label: string }[] = [
  { dim: 'materialGroup', label: 'Material group' },
  { dim: 'materialType', label: 'Material type' },
  { dim: 'materialId', label: 'Material' },
]

export function TotalsTable({ fc, days, dim, f, uom }: { fc: Forecast; days: number; dim: TotalsDim; f: { type: string; group: string }; uom: string }) {
  const label = DIMS.find((d) => d.dim === dim)?.label ?? ''
  const data = useMemo(() => totalsBy(fc.totals, days, dim, f).filter((r) => r.uom === uom), [fc, days, dim, f, uom])
  const columns = useMemo<ColumnDef<TotalsRow, any>[]>(() => [
    { id: 'key', header: label, accessorFn: (r) => r.key, cell: (c) => (dim === 'materialGroup' ? titleCase(c.row.original.key) : <span className="num">{c.row.original.key}</span>) },
    { id: 'uom', header: 'Unit', accessorFn: (r) => r.uom },
    { id: 'materials', header: 'Materials', accessorFn: (r) => r.materials, meta: { numeric: true } },
    { id: 'pred', header: `${horizonLabel(days)} total`, accessorFn: (r) => r.predicted, meta: { numeric: true }, cell: (c) => formatQty(c.row.original.predicted, c.row.original.uom) },
  ], [label, dim, days])
  return <DataTable data={data} columns={columns} caption={`Forecast ${horizonLabel(days)} totals by ${label}`} initialSort={[{ id: 'pred', desc: true }]} maxHeight="max-h-[360px]" />
}

export function TotalsPanel({ fc, days, f, uom }: { fc: Forecast; days: number; f: { type: string; group: string }; uom: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {DIMS.map((d) => (
        <Panel key={d.dim} title={`By ${d.label.toLowerCase()}`} subtitle={`${horizonLabel(days)} totals in ${uom}; sums of the published totals rows. No band: quantiles cannot be summed.`}>
          <TotalsTable fc={fc} days={days} dim={d.dim} f={f} uom={uom} />
        </Panel>
      ))}
    </div>
  )
}
