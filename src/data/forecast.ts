import { ALL } from './filters'
import type { Forecast, ForecastHoldout, ForecastRow, ForecastTotal } from './types'

export const HORIZON_MONTHS: Record<number, number> = { 90: 3, 180: 6, 365: 12 }

export function horizonLabel(days: number): string {
  const m = HORIZON_MONTHS[days]
  return m ? `${m} months` : `${days} days`
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Last date covered by a horizon: forecastFrom + days - 1. */
export function horizonEnd(forecastFrom: string, days: number): string {
  return addDays(forecastFrom, days - 1)
}

/** Horizon totals per unit, taken from the published totals rows (never one day times n). */
export function horizonTotalsByUom(totals: ForecastTotal[], days: number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const t of totals) if (t.days === days) out[t.uom] = (out[t.uom] ?? 0) + t.predicted
  return out
}

export interface TotalsRow { key: string; uom: string; predicted: number; materials: number }

export type TotalsDim = 'materialGroup' | 'materialType' | 'materialId'

/** Sum of `totals` rows for a horizon, grouped by a dimension and unit. Quantities are never added across units. */
export function totalsBy(totals: ForecastTotal[], days: number, dim: TotalsDim, f: { type: string; group: string }): TotalsRow[] {
  const map = new Map<string, TotalsRow>()
  for (const t of totals) {
    if (t.days !== days) continue
    if (f.type !== ALL && t.materialType !== f.type) continue
    if (f.group !== ALL && t.materialGroup !== f.group) continue
    const k = `${t[dim]}|${t.uom}`
    const e = map.get(k) ?? { key: t[dim], uom: t.uom, predicted: 0, materials: 0 }
    e.predicted += t.predicted
    e.materials += 1
    map.set(k, e)
  }
  return [...map.values()].sort((a, b) => a.uom.localeCompare(b.uom) || b.predicted - a.predicted)
}

export interface Point { date: string; value: number }

/** Daily forecast per unit from byGroupDay, limited to the horizon and optionally a group. */
export function forecastDailyForUnit(fc: Forecast, uom: string, days: number, group: string): Point[] {
  const m = new Map<string, number>()
  for (const r of fc.byGroupDay ?? []) {
    if (r.uom !== uom || r.dayAhead > days) continue
    if (group !== ALL && r.materialGroup !== group) continue
    m.set(r.date, (m.get(r.date) ?? 0) + r.predicted)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }))
}

export interface BandPoint extends Point { lower: number | null; upper: number | null }

/** One material's forecast rows with their lower-upper band, limited to the horizon. */
export function forecastForMaterial(rows: ForecastRow[], materialId: string, days: number): BandPoint[] {
  return rows
    .filter((r) => r.materialId === materialId && r.dayAhead <= days)
    .sort((a, b) => a.dayAhead - b.dayAhead)
    .map((r) => ({ date: r.date, value: r.predicted, lower: r.lower, upper: r.upper }))
}

export interface MonthRow { month: string; predicted: number; days: number; partial: boolean }

/** Monthly totals per unit, summed from byGroupDay inside the horizon. `days` counts the forecast days of that month
 *  inside the horizon; a month cut by the horizon (or starting late) is flagged partial against its calendar length. */
export function forecastMonthsForUnit(fc: Forecast, uom: string, days: number, group: string): MonthRow[] {
  const m = new Map<string, { predicted: number; dates: Set<string> }>()
  for (const r of fc.byGroupDay ?? []) {
    if (r.uom !== uom || r.dayAhead > days) continue
    if (group !== ALL && r.materialGroup !== group) continue
    const k = r.date.slice(0, 7)
    const e = m.get(k) ?? { predicted: 0, dates: new Set<string>() }
    e.predicted += r.predicted
    e.dates.add(r.date)
    m.set(k, e)
  }
  return [...m.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, e]) => ({ month, predicted: e.predicted, days: e.dates.size, partial: e.dates.size < daysInMonth(month) }))
}

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function shutdownDateSet(days: { date: string }[]): Set<string> {
  return new Set(days.map((d) => d.date))
}

export function backtestDailyForUnit(h: ForecastHoldout, uom: string, group: string): { date: string; actual: number; predicted: number }[] {
  const m = new Map<string, { actual: number; predicted: number }>()
  for (const r of h.byGroupDay) {
    if (r.uom !== uom) continue
    if (group !== ALL && r.materialGroup !== group) continue
    const e = m.get(r.date) ?? { actual: 0, predicted: 0 }
    e.actual += r.actual
    e.predicted += r.predicted
    m.set(r.date, e)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, e]) => ({ date, ...e }))
}

export function backtestMonthly(daily: { date: string; actual: number; predicted: number }[]): { month: string; actual: number; predicted: number }[] {
  const m = new Map<string, { actual: number; predicted: number }>()
  for (const d of daily) {
    const k = d.date.slice(0, 7)
    const e = m.get(k) ?? { actual: 0, predicted: 0 }
    e.actual += d.actual
    e.predicted += d.predicted
    m.set(k, e)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, e]) => ({ month, ...e }))
}

export function backtestForMaterial(h: ForecastHoldout, materialId: string) {
  return h.series.filter((r) => r.materialId === materialId).sort((a, b) => a.date.localeCompare(b.date))
}

export function forecastUnits(fc: Forecast): string[] {
  return [...new Set(fc.totals.map((t) => t.uom))].sort()
}
