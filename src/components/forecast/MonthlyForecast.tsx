import { formatMonth, formatNum } from '../../data/format'
import type { MonthRow } from '../../data/forecast'
import { axisCommon, Chart, tooltipCommon } from '../chart/Chart'
import { Panel } from '../ui/Panel'

export function MonthlyForecast({ months, uom }: { months: MonthRow[]; uom: string }) {
  return (
    <Panel title="Monthly forecast totals" subtitle={`Forecast quantity in ${uom} per calendar month, up to the selected horizon. A month with fewer forecast days is marked partial.`}>
      <Chart
        label={`Monthly forecast totals in ${uom}`}
        height={260}
        build={(c) => ({
          grid: { left: 8, right: 16, top: 16, bottom: 24, containLabel: true },
          tooltip: { ...tooltipCommon(c), axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? `${formatNum(v, 0)} ${uom}` : '—') },
          xAxis: { type: 'category', data: months.map((m) => m.month), ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatMonth(v) } },
          yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) } },
          series: [{ type: 'bar', data: months.map((m) => ({ value: m.predicted, itemStyle: { color: c.accent, opacity: m.partial ? 0.5 : 1, borderRadius: [3, 3, 0, 0] } })) }],
        })}
      />
      <div className="overflow-x-auto rounded-md border border-line"><table className="w-full text-sm">
        <caption className="sr-only">Monthly forecast totals</caption>
        <thead><tr><th className="th">Month</th><th className="th text-right">Forecast ({uom})</th><th className="th text-right">Forecast days</th></tr></thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <td className="td">{formatMonth(m.month)}</td>
              <td className="td td-num">{formatNum(m.predicted, 0)}</td>
              <td className="td td-num">{m.days}{m.partial ? ' (partial month)' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Panel>
  )
}
