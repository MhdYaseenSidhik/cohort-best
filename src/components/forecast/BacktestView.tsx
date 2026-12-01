import { useMemo } from 'react'
import { formatDate, formatFractionPct, formatNum } from '../../data/format'
import { backtestDailyForUnit, backtestForMaterial, backtestMonthly, shutdownDateSet } from '../../data/forecast'
import type { ForecastHoldout } from '../../data/types'
import { axisCommon, Chart, tooltipCommon } from '../chart/Chart'
import { Notice, Panel, Stat } from '../ui/Panel'
import { BacktestChart } from './BacktestChart'

export function BacktestBanner({ h }: { h: ForecastHoldout }) {
  return (
    <Notice tone="backtest" title="BACKTEST, not a forecast.">
      Predictions for the held-out days {formatDate(h.holdoutFrom)} to {formatDate(h.holdoutTo)}, which the model did not see. They show how well the model would have predicted a year that is already known.
    </Notice>
  )
}

export function BacktestView({ h, uom, group, material }: { h: ForecastHoldout; uom: string; group: string; material: string }) {
  const shutdown = useMemo(() => shutdownDateSet(h.plannedShutdownDaysInHoldout), [h])
  const daily = useMemo(() => backtestDailyForUnit(h, uom, group), [h, uom, group])
  const monthly = useMemo(() => backtestMonthly(daily), [daily])
  const matPts = useMemo(() => (material !== 'ALL' ? backtestForMaterial(h, material) : []), [h, material])
  const sd = h.error.shutdownDays
  const points = material !== 'ALL' ? matPts : daily
  return (
    <div className="flex flex-col gap-4">
      <BacktestBanner h={h} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Backtest daily MAE" value={formatNum(h.error.mae, 2)} hint="per material-day, mixed units" />
        <Stat label="Backtest daily WAPE" value={formatFractionPct(h.error.wape)} hint="weighted absolute % error" />
        {h.error.totals.map((t) => <Stat key={t.days} label={`Backtest WAPE, ${t.days}-day totals`} value={formatFractionPct(t.wape)} />)}
      </div>
      <Panel title={material !== 'ALL' ? `Backtest: ${material}, actual versus predicted (2025)` : `Backtest: actual versus predicted, ${uom} (2025)`} subtitle="Held-out days. Shaded: planned shutdown days that fall in 2025. The model was not given them.">
        {points.length ? <BacktestChart points={points} shutdownDates={shutdown} uom={material !== 'ALL' ? (matPts[0]?.uom ?? uom) : uom} label="Backtest: actual versus predicted for held-out 2025 days" /> : <p className="text-sm text-t2">No backtest rows for this selection.</p>}
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Backtest by month, ${uom}`} subtitle="Sum of held-out days per month.">
          <Chart label="Backtest monthly actual versus predicted" height={260} build={(c) => ({
            grid: { left: 8, right: 16, top: 32, bottom: 24, containLabel: true },
            legend: { top: 0, textStyle: { color: c.text2 } },
            tooltip: { ...tooltipCommon(c), axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? `${formatNum(v, 0)} ${uom}` : '—') },
            xAxis: { type: 'category', data: monthly.map((m) => m.month), ...axisCommon(c) },
            yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatNum(v, 0) } },
            series: [
              { name: 'Actual', type: 'bar', data: monthly.map((m) => m.actual), itemStyle: { color: c.actual } },
              { name: 'Backtest prediction', type: 'bar', data: monthly.map((m) => m.predicted), itemStyle: { color: c.series[1] } },
            ],
          })} />
        </Panel>
        <Panel title="Shutdown days in the backtest" subtitle={`${sd.days ?? h.plannedShutdownDaysInHoldout.length} planned shutdown days in 2025, average per material-day (mixed units).`}>
          <div className="overflow-x-auto rounded-md border border-line"><table className="w-full text-sm">
            <caption className="sr-only">Backtest on shutdown versus other days</caption>
            <thead><tr><th className="th">Days</th><th className="th text-right">Actual</th><th className="th text-right">Backtest prediction</th></tr></thead>
            <tbody>
              <tr><td className="td">Planned shutdown days</td><td className="td td-num">{formatNum(sd.actualAvg, 2)}</td><td className="td td-num">{formatNum(sd.predictedAvg, 2)}</td></tr>
              {sd.nonShutdownActualAvg != null && <tr><td className="td">Other days</td><td className="td td-num">{formatNum(sd.nonShutdownActualAvg, 2)}</td><td className="td td-num">{formatNum(sd.nonShutdownPredictedAvg ?? 0, 2)}</td></tr>}
            </tbody>
          </table></div>
          <Notice tone="warn">On shutdown days the model predicted about {formatNum(sd.predictedAvg / sd.actualAvg, 1)}× the actual, because it was not given shutdown dates. Forecast days that fall in a planned shutdown should be read as an overstatement.</Notice>
        </Panel>
      </div>
    </div>
  )
}
