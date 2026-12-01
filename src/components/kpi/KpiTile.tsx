import { Info } from 'lucide-react'
import { formatDate, formatKpiFull, formatKpiValue } from '../../data/format'
import { kpiSeries, kpiSnapshot, latestKpiMonth } from '../../data/kpi'
import type { Kpis, KpiCatalogEntry } from '../../data/types'
import { Delta } from './Delta'
import { Sparkline } from './Sparkline'

export function KpiTile({ kpis, code, plant, asOf }: { kpis: Kpis; code: string; plant: string; asOf: string }) {
  const entry: KpiCatalogEntry | undefined = kpis.catalog.find((c) => c.code === code)
  if (!entry) return <NotInData label={code} />
  const series = kpiSeries(kpis, plant, code)
  const month = latestKpiMonth(asOf)
  const snap = kpiSnapshot(series, month)
  return (
    <article className="card flex min-w-0 flex-col gap-2 p-4" aria-label={entry.label}>
      <header className="flex items-start justify-between gap-2">
        <h3 className="text-xs font-medium text-t2">{entry.label}</h3>
        <button
          type="button"
          title={`${entry.definition} Unit: ${entry.uom}. As of ${formatDate(asOf)}.`}
          aria-label={`Definition: ${entry.definition}`}
          className="-mb-3 -mr-3 -mt-3 inline-flex size-c-lg shrink-0 items-center justify-center rounded-sm text-t3 transition-colors hover:text-t1"
        >
          <Info size={14} aria-hidden />
        </button>
      </header>
      <p className="num text-xl font-semibold text-t1" title={snap.value != null ? formatKpiFull(snap.value, entry.uom) : undefined}>
        {snap.value != null ? formatKpiValue(snap.value, entry.uom) : 'n/a'}
      </p>
      <Delta change={snap.deltaPrior} base={snap.prior} direction={entry.direction} uom={entry.uom} label="vs prior month" />
      <Sparkline values={series.filter((s) => s.month <= month).slice(-12).map((s) => s.value)} label={`${entry.label}, last 12 months`} />
      <p className="text-xs text-t3">{entry.definition}</p>
      <p className="text-xs text-t3">Unit {entry.uom} · as of {formatDate(asOf)}</p>
    </article>
  )
}

export function NotInData({ label, why = 'Not in the published data; nothing is computed in its place.' }: { label: string; why?: string }) {
  return (
    <article className="card flex min-w-0 flex-col gap-2 border-dashed p-4" aria-label={`${label}: not in data`}>
      <h3 className="text-xs font-medium text-t2">{label}</h3>
      <p className="text-xl font-semibold text-t3">Not in data</p>
      <p className="text-xs text-t3">{why}</p>
    </article>
  )
}
