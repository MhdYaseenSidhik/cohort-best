import { formatKpiFull, formatKpiValue, formatMonth } from '../../data/format'
import { kpiSeries, shiftMonth } from '../../data/kpi'
import type { KpiCatalogEntry, Kpis } from '../../data/types'
import { axisCommon, Chart, tooltipCommon } from '../chart/Chart'
import { Panel } from '../ui/Panel'

/** Monthly trend with the prior year overlaid. */
export function KpiTrendChart({ kpis, entry, plant, from, to }: { kpis: Kpis; entry: KpiCatalogEntry; plant: string; from: string; to: string }) {
  const all = kpiSeries(kpis, plant, entry.code)
  const rows = all.filter((s) => (!from || s.month >= from) && (!to || s.month <= to))
  const byMonth = new Map(all.map((s) => [s.month, s.value]))
  return (
    <Panel title={`${entry.label}: monthly trend`} subtitle={`${entry.definition} Dotted line: same month a year earlier. Unit ${entry.uom}.`}>
      <Chart
        label={`${entry.label} monthly trend`}
        build={(c) => ({
          grid: { left: 8, right: 16, top: 32, bottom: 24, containLabel: true },
          legend: { top: 0, textStyle: { color: c.text2 } },
          tooltip: { ...tooltipCommon(c), valueFormatter: (v: unknown) => (typeof v === 'number' ? formatKpiFull(v, entry.uom) : '—') },
          xAxis: { type: 'category', data: rows.map((r) => r.month), ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: string) => formatMonth(v) } },
          yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatKpiValue(v, entry.uom) } },
          series: [
            { name: 'This year', type: 'line', data: rows.map((r) => r.value), showSymbol: false, lineStyle: { color: c.accent, width: 2 }, itemStyle: { color: c.accent } },
            { name: 'Same month last year', type: 'line', data: rows.map((r) => byMonth.get(shiftMonth(r.month, -12)) ?? null), showSymbol: false, lineStyle: { color: c.actual, width: 1.5, type: 'dotted' }, itemStyle: { color: c.actual } },
          ],
        })}
      />
    </Panel>
  )
}
