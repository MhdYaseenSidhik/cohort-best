import { formatDate, formatNum } from '../../data/format'
import { shutdownRuns } from '../../data/consumption'
import { axisCommon, Chart, shutdownAreas } from '../chart/Chart'

export interface ForecastChartProps {
  actual: { date: string; value: number }[]
  forecast: { date: string; value: number; lower?: number | null; upper?: number | null }[]
  shutdownDates: Set<string>
  uom: string
  label: string
  height?: number
}

const bandOf = (p: { lower?: number | null; upper?: number | null }) => p.lower != null && p.upper != null

/** Last actual days followed by the forecast days; band for one material only; planned shutdown days shaded. */
export function ForecastChart({ actual, forecast, shutdownDates, uom, label, height = 340 }: ForecastChartProps) {
  const axis = [...actual.map((a) => a.date), ...forecast.map((f) => f.date)]
  const aMap = new Map(actual.map((a) => [a.date, a.value]))
  const fMap = new Map(forecast.map((f) => [f.date, f]))
  const hasBand = forecast.some(bandOf)
  const runs = shutdownRuns(axis, shutdownDates)
  const firstForecast = forecast[0]?.date
  return (
    <Chart
      label={label}
      height={height}
      build={(c) => ({
        grid: { left: 8, right: 16, top: 40, bottom: 56, containLabel: true },
        legend: { top: 0, textStyle: { color: c.text2 }, data: ['Actual', 'Forecast', ...(hasBand ? ['Band 10–90%'] : []), ...(runs.length ? ['Planned shutdown'] : [])] },
        tooltip: {
          trigger: 'axis', backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text, fontSize: 12 }, confine: true,
          formatter: (params: unknown) => {
            const d = (params as { axisValue: string }[])[0]?.axisValue
            const a = aMap.get(d)
            const f = fMap.get(d)
            const lines = [`<strong>${formatDate(d)}</strong>${shutdownDates.has(d) ? ' · planned shutdown' : ''}`]
            if (a != null) lines.push(`Actual: ${formatNum(a, 0)} ${uom}`)
            if (f) {
              lines.push(`Forecast: ${formatNum(f.value, 0)} ${uom}`)
              if (bandOf(f)) lines.push(`Band 10–90%: ${formatNum(f.lower as number, 0)} to ${formatNum(f.upper as number, 0)} ${uom}`)
            }
            return lines.join('<br/>')
          },
        },
        xAxis: { type: 'category', data: axis, boundaryGap: false, ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatDate(v).replace(/ (\d{4})$/, ' $1') } },
        yAxis: { type: 'value', scale: false, ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) }, name: uom, nameTextStyle: { color: c.text2 } },
        dataZoom: [{ type: 'inside' }, { type: 'slider', height: 20, bottom: 8, borderColor: c.border, textStyle: { color: c.text2 } }],
        series: [
          { name: 'Actual', type: 'line', showSymbol: false, data: axis.map((d) => aMap.get(d) ?? null), lineStyle: { color: c.actual, width: 1.5 }, itemStyle: { color: c.actual } },
          ...(hasBand ? [
            { name: 'Band floor', type: 'line', stack: 'band', showSymbol: false, silent: true, data: axis.map((d) => { const f = fMap.get(d); return f && bandOf(f) ? f.lower : null }), lineStyle: { opacity: 0 }, tooltip: { show: false } },
            { name: 'Band 10–90%', type: 'line', stack: 'band', showSymbol: false, silent: true, data: axis.map((d) => { const f = fMap.get(d); return f && bandOf(f) ? (f.upper as number) - (f.lower as number) : null }), lineStyle: { opacity: 0 }, areaStyle: { color: c.accent, opacity: 0.18 }, itemStyle: { color: c.accent } },
          ] : []),
          {
            name: 'Forecast', type: 'line', showSymbol: false, data: axis.map((d) => fMap.get(d)?.value ?? null), lineStyle: { color: c.accent, width: 2 }, itemStyle: { color: c.accent },
            markArea: runs.length ? shutdownAreas(runs, c) : undefined,
            markLine: firstForecast ? { silent: true, symbol: 'none', lineStyle: { color: c.border, type: 'dashed' }, label: { formatter: 'Forecast starts', color: c.text2 }, data: [{ xAxis: firstForecast }] } : undefined,
          },
          ...(runs.length ? [{ name: 'Planned shutdown', type: 'line', data: [], itemStyle: { color: c.shutdown }, lineStyle: { color: c.shutdown } }] : []),
        ],
      })}
    />
  )
}
