import { useMemo } from 'react'
import { clipRange, dailySeries, lastNDays, selectConsumption } from '../../data/consumption'
import { formatDate } from '../../data/format'
import { forecastDailyForUnit, forecastForMaterial, forecastMonthsForUnit, horizonEnd, horizonLabel, shutdownDateSet } from '../../data/forecast'
import type { ConsumptionDaily, Forecast } from '../../data/types'
import { Notice, Panel } from '../ui/Panel'
import { ForecastChart } from './ForecastChart'
import { HorizonTiles, TotalsPanel } from './HorizonTotals'
import { MonthlyForecast } from './MonthlyForecast'

interface Props { fc: Forecast; cons: ConsumptionDaily; days: number; uom: string; group: string; type: string; material: string }

export function ForecastView({ fc, cons, days, uom, group, type, material }: Props) {
  const shutdown = useMemo(() => shutdownDateSet(fc.plannedShutdownDays), [fc])
  const from = fc.forecastFrom ?? ''
  const to = horizonEnd(from, days)
  const actual = useMemo(() => {
    const rows = selectConsumption(cons.rows, { uom, type, group, material })
    return lastNDays(clipRange(dailySeries(rows), '', cons.to), 90)
  }, [cons, uom, type, group, material])
  const points = useMemo(() => {
    if (material !== 'ALL') return forecastForMaterial(fc.rows, material, days)
    return forecastDailyForUnit(fc, uom, days, group)
  }, [fc, uom, days, group, material])
  const months = useMemo(() => forecastMonthsForUnit(fc, uom, days, group), [fc, uom, days, group])
  const shutInHorizon = fc.plannedShutdownDays.filter((d) => d.date <= to).length
  return (
    <div className="flex flex-col gap-4">
      <Notice tone="info" title={`${horizonLabel(days)} horizon.`}>
        Forecast of future days {formatDate(from)} to {formatDate(to)} ({days} days, {horizonLabel(days)}), from experiment {fc.experimentId}. It is not a backtest.
      </Notice>
      <HorizonTiles fc={fc} days={days} />
      <Panel
        title={material !== 'ALL' ? `Daily forecast: ${material}, with band` : `Daily forecast: ${uom}${group !== 'ALL' ? `, ${group.replace(/_/g, ' ').toLowerCase()}` : ''}`}
        subtitle={material !== 'ALL' ? 'Last 90 days of actuals, then forecast days. Shaded band is the 10–90% quantile range of this material.' : 'Last 90 days of actuals, then forecast days (sum of materials in this unit). No band: quantiles cannot be summed. Select one material to see its band.'}
      >
        <ForecastChart actual={actual} forecast={points} shutdownDates={shutdown} uom={uom} label={`Daily forecast in ${uom}, ${horizonLabel(days)}`} />
        <Notice tone="warn" title={`Planned shutdown days: ${shutInHorizon} in this horizon.`}>
          {fc.plannedShutdownDays.length ? `Shaded in amber (${[...new Set(fc.plannedShutdownDays.map((d) => d.shutdownId))].join(', ')}). ` : ''}The model was not given these dates, so expect real consumption on those days to be far lower than the forecast.
        </Notice>
      </Panel>
      <TotalsPanel fc={fc} days={days} f={{ type, group }} uom={uom} />
      <MonthlyForecast months={months} uom={uom} />
    </div>
  )
}
