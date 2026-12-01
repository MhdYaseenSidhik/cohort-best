import { formatDate, formatNum } from '../../data/format'
import { movingAverage, shutdownRuns } from '../../data/consumption'
import type { DayPoint } from '../../data/consumption'
import { axisCommon, Chart, shutdownAreas } from '../chart/Chart'

/** Daily net consumption with 7- and 30-day moving averages, a date-range brush and shaded shutdown days. */
export function ConsumptionChart({ points, shutdownDates, uom, brushFrom, brushTo }: { points: DayPoint[]; shutdownDates: Set<string>; uom: string; brushFrom?: string; brushTo?: string }) {
  const axis = points.map((p) => p.date)
  const ma7 = movingAverage(points, 7)
  const ma30 = movingAverage(points, 30)
  const runs = shutdownRuns(axis, shutdownDates)
  const startValue = brushFrom && axis.includes(brushFrom) ? brushFrom : undefined
  const endValue = brushTo && axis.includes(brushTo) ? brushTo : undefined
  return (
    <Chart
      label={`Daily net consumption in ${uom}`}
      height={360}
      build={(c) => ({
        grid: { left: 8, right: 16, top: 40, bottom: 56, containLabel: true },
        legend: { top: 0, textStyle: { color: c.text2 }, data: ['Daily', '7-day average', '30-day average', ...(runs.length ? ['Planned shutdown'] : [])] },
        tooltip: {
          trigger: 'axis', backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text, fontSize: 12 }, confine: true,
          formatter: (params: unknown) => {
            const ps = params as { axisValue: string; seriesName: string; value: number | null }[]
            const d = ps[0]?.axisValue
            return [`<strong>${formatDate(d)}</strong>${shutdownDates.has(d) ? ' · planned shutdown' : ''}`, ...ps.filter((p) => p.value != null && p.seriesName !== 'Planned shutdown').map((p) => `${p.seriesName}: ${formatNum(p.value as number, p.seriesName === 'Daily' ? 0 : 1)} ${uom}`)].join('<br/>')
          },
        },
        xAxis: { type: 'category', data: axis, boundaryGap: false, ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatDate(v) } },
        yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) }, name: uom, nameTextStyle: { color: c.text2 } },
        dataZoom: [
          { type: 'inside', startValue, endValue },
          { type: 'slider', height: 22, bottom: 8, startValue, endValue, borderColor: c.border, textStyle: { color: c.text2 } },
        ],
        series: [
          { name: 'Daily', type: 'line', showSymbol: false, data: points.map((p) => p.value), lineStyle: { color: c.actual, width: 1, opacity: 0.8 }, itemStyle: { color: c.actual }, markArea: runs.length ? shutdownAreas(runs, c) : undefined },
          { name: '7-day average', type: 'line', showSymbol: false, data: ma7, lineStyle: { color: c.series[0], width: 2 }, itemStyle: { color: c.series[0] } },
          { name: '30-day average', type: 'line', showSymbol: false, data: ma30, lineStyle: { color: c.series[2], width: 2 }, itemStyle: { color: c.series[2] } },
          ...(runs.length ? [{ name: 'Planned shutdown', type: 'line', data: [], itemStyle: { color: c.shutdown }, lineStyle: { color: c.shutdown } }] : []),
        ],
      })}
    />
  )
}
