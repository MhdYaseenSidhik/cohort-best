import { formatMonth, formatNum } from '../../data/format'
import { axisCommon, Chart, tooltipCommon } from '../chart/Chart'
import { Panel } from '../ui/Panel'

export function MonthlyTotals({ months, uom }: { months: { month: string; value: number; days: number }[]; uom: string }) {
  return (
    <Panel title="Monthly totals" subtitle={`Net consumption in ${uom} for the selected range. A month with fewer days than the calendar is partial.`}>
      <Chart
        label={`Monthly consumption totals in ${uom}`}
        height={260}
        build={(c) => ({
          grid: { left: 8, right: 16, top: 16, bottom: 24, containLabel: true },
          tooltip: { ...tooltipCommon(c), axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? `${formatNum(v, 0)} ${uom}` : '—') },
          xAxis: { type: 'category', data: months.map((m) => m.month), ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatMonth(v) } },
          yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) } },
          series: [{ type: 'bar', data: months.map((m) => m.value), itemStyle: { color: c.accent, borderRadius: [3, 3, 0, 0] } }],
        })}
      />
    </Panel>
  )
}
