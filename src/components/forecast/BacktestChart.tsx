import { formatDate, formatNum } from '../../data/format'
import { shutdownRuns } from '../../data/consumption'
import { axisCommon, Chart, shutdownAreas } from '../chart/Chart'

export interface BacktestPoint { date: string; actual: number; predicted: number; lower?: number | null; upper?: number | null }

/** Held-out 2025 days: actual versus predicted. Always titled as a backtest; predicted is teal, never the forecast accent. */
export function BacktestChart({ points, shutdownDates, uom, label, height = 340 }: { points: BacktestPoint[]; shutdownDates: Set<string>; uom: string; label: string; height?: number }) {
  const axis = points.map((p) => p.date)
  const runs = shutdownRuns(axis, shutdownDates)
  const hasBand = points.some((p) => p.lower != null && p.upper != null)
  return (
    <Chart
      label={label}
      height={height}
      build={(c) => ({
        grid: { left: 8, right: 16, top: 40, bottom: 56, containLabel: true },
        legend: { top: 0, textStyle: { color: c.text2 }, data: ['Actual', 'Backtest prediction', ...(hasBand ? ['Backtest band 10–90%'] : []), ...(runs.length ? ['Planned shutdown'] : [])] },
        tooltip: {
          trigger: 'axis', backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text, fontSize: 12 }, confine: true,
          formatter: (params: unknown) => {
            const d = (params as { axisValue: string }[])[0]?.axisValue
            const p = points.find((x) => x.date === d)
            if (!p) return ''
            const l = [`<strong>${formatDate(d)}</strong> · backtest${shutdownDates.has(d) ? ' · planned shutdown' : ''}`, `Actual: ${formatNum(p.actual, 0)} ${uom}`, `Predicted: ${formatNum(p.predicted, 0)} ${uom}`]
            if (p.lower != null && p.upper != null) l.push(`Band: ${formatNum(p.lower, 0)} to ${formatNum(p.upper, 0)} ${uom}`)
            return l.join('<br/>')
          },
        },
        xAxis: { type: 'category', data: axis, boundaryGap: false, ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatDate(v) } },
        yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) }, name: uom, nameTextStyle: { color: c.text2 } },
        dataZoom: [{ type: 'inside' }, { type: 'slider', height: 20, bottom: 8, borderColor: c.border, textStyle: { color: c.text2 } }],
        series: [
          { name: 'Actual', type: 'line', showSymbol: false, data: points.map((p) => p.actual), lineStyle: { color: c.actual, width: 1.5 }, itemStyle: { color: c.actual } },
          ...(hasBand ? [
            { name: 'Band floor', type: 'line', stack: 'band', showSymbol: false, silent: true, data: points.map((p) => p.lower ?? null), lineStyle: { opacity: 0 } },
            { name: 'Backtest band 10–90%', type: 'line', stack: 'band', showSymbol: false, silent: true, data: points.map((p) => (p.lower != null && p.upper != null ? p.upper - p.lower : null)), lineStyle: { opacity: 0 }, areaStyle: { color: c.series[1], opacity: 0.16 }, itemStyle: { color: c.series[1] } },
          ] : []),
          { name: 'Backtest prediction', type: 'line', showSymbol: false, data: points.map((p) => p.predicted), lineStyle: { color: c.series[1], width: 2 }, itemStyle: { color: c.series[1] }, markArea: runs.length ? shutdownAreas(runs, c) : undefined },
          ...(runs.length ? [{ name: 'Planned shutdown', type: 'line', data: [], itemStyle: { color: c.shutdown }, lineStyle: { color: c.shutdown } }] : []),
        ],
      })}
    />
  )
}
