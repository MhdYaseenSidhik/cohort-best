import { useMemo } from 'react'
import { ConsumptionChart } from '../components/consumption/ConsumptionChart'
import { MonthlyTotals } from '../components/consumption/MonthlyTotals'
import { Segmented, Select } from '../components/ui/Controls'
import { EmptyBlock, Gate } from '../components/ui/States'
import { Notice, PageHeader, Panel, Stat } from '../components/ui/Panel'
import { clipRange, consumptionUnits, dailySeries, monthlyTotals, rangeStats, selectConsumption } from '../data/consumption'
import { formatDate, formatNum, titleCase } from '../data/format'
import { shutdownDateSet } from '../data/forecast'
import { useDataset } from '../state/useDataset'
import { useParam } from '../state/url'
import { useFilters } from '../state/useFilters'
import type { ConsumptionDaily, ForecastHoldout } from '../data/types'

function Body({ c, h }: { c: ConsumptionDaily; h: ForecastHoldout }) {
  const [f, , reset] = useFilters()
  const [uomParam, setUom] = useParam('uom', 'EA')
  const [material, setMaterial] = useParam('mat', 'ALL')
  const units = consumptionUnits(c.rows)
  const uom = units.includes(uomParam) ? uomParam : units[0]
  const inUnit = useMemo(() => c.rows.filter((r) => r.uom === uom && (f.type === 'ALL' || r.materialType === f.type) && (f.group === 'ALL' || r.materialGroup === f.group)), [c.rows, uom, f.type, f.group])
  const mats = useMemo(() => [...new Set(inUnit.map((r) => r.materialId))].sort(), [inUnit])
  const mat = mats.includes(material) ? material : 'ALL'
  const rows = useMemo(() => selectConsumption(c.rows, { uom, type: f.type, group: f.group, material: mat }), [c.rows, uom, f.type, f.group, mat])
  const all = useMemo(() => dailySeries(rows), [rows])
  const from = f.from ? `${f.from}-01` : ''
  const to = f.to ? `${f.to}-31` : ''
  const ranged = useMemo(() => clipRange(all, from, to), [all, from, to])
  const stats = rangeStats(ranged)
  const shutdown = shutdownDateSet(h.plannedShutdownDaysInHoldout)
  const inRangeShut = ranged.filter((p) => shutdown.has(p.date)).length
  if (!rows.length) return <EmptyBlock title="No consumption for this selection" hint="consumption_daily.json has no rows for this unit, type and group. Try another unit or reset the filters." onReset={reset} />
  const first = ranged[0]?.date
  const last = ranged[ranged.length - 1]?.date
  return (
    <>
      <div className="card grid grid-cols-2 items-end gap-3 p-3 md:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-1 md:col-span-1"><span className="text-xs font-medium text-t2">Quantity unit</span><Segmented label="Quantity unit" value={uom} options={units.map((u) => ({ value: u, label: u }))} onChange={setUom} /></div>
        <Select label="Material" value={mat} onChange={setMaterial} options={[{ value: 'ALL', label: `All materials in ${uom}` }, ...mats.map((m) => ({ value: m, label: m }))]} />
      </div>
      <Notice tone="info">Quantities are net consumption (issues minus reversals) in {uom} only; units are never added together. Group filter: {f.group === 'ALL' ? 'all groups' : titleCase(f.group)}.</Notice>
      {ranged.length === 0 ? <EmptyBlock title="No days in this month range" hint="Consumption covers 2022-01 to 2025-12. Widen the month range." onReset={reset} /> : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label={`Total in range (${uom})`} value={formatNum(stats.total, 0)} hint={`${formatDate(first)} to ${formatDate(last)}`} />
            <Stat label={`Average per day (${uom})`} value={formatNum(stats.avg, 0)} hint={`${stats.days} days`} />
            <Stat label="Peak day" value={stats.peak ? formatNum(stats.peak.value, 0) : '—'} hint={stats.peak ? formatDate(stats.peak.date) : ''} />
            <Stat label="Planned shutdown days shaded" value={inRangeShut} hint="2025 only: the only past shutdowns in the data" />
          </div>
          <Panel title="Daily net consumption" subtitle="Drag the slider under the chart to change the date range. Shaded bands are planned shutdown days.">
            <ConsumptionChart points={ranged} shutdownDates={shutdown} uom={uom} />
          </Panel>
          <MonthlyTotals months={monthlyTotals(ranged)} uom={uom} />
        </>
      )}
    </>
  )
}

export default function ConsumptionPage() {
  const cons = useDataset('consumption_daily')
  const hold = useDataset('forecast_holdout')
  return (
    <>
      <PageHeader title="Daily consumption" description="Daily net consumption by material group and material, per unit of measure, with 7- and 30-day moving averages and planned shutdown days shaded." />
      <Gate state={cons} label="daily consumption (11 MB)">{(c) => <Gate state={hold} label="shutdown days">{(h) => <Body c={c} h={h} />}</Gate>}</Gate>
    </>
  )
}
