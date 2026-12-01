import type { Direction, KpiRow, Kpis } from './types'

export const ALL_PLANTS_ID = 'ALL_PLANTS'

/** The All plants view shows the published ALL_PLANTS rows; it never sums plants. */
export function kpiPlantKey(plant: string): string {
  return plant === 'ALL' ? ALL_PLANTS_ID : plant
}

export function kpiSeries(kpis: Kpis, plant: string, code: string): { month: string; value: number }[] {
  const key = kpiPlantKey(plant)
  return kpis.rows
    .filter((r: KpiRow) => r.plantId === key && r.kpiCode === code)
    .map((r) => ({ month: r.month, value: r.value }))
    .sort((a, b) => a.month.localeCompare(b.month))
}

export function shiftMonth(ym: string, deltaMonths: number): string {
  const [y, m] = ym.split('-').map(Number)
  const idx = y * 12 + (m - 1) + deltaMonths
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

export interface KpiSnapshot {
  value: number | null
  prior: number | null
  yoy: number | null
  deltaPrior: number | null
  deltaYoy: number | null
  pctPrior: number | null
}

const delta = (a: number | null, b: number | null) => (a == null || b == null ? null : a - b)

export function kpiSnapshot(series: { month: string; value: number }[], month: string): KpiSnapshot {
  const at = (m: string) => series.find((s) => s.month === m)?.value ?? null
  const value = at(month)
  const prior = at(shiftMonth(month, -1))
  const yoy = at(shiftMonth(month, -12))
  const deltaPrior = delta(value, prior)
  return {
    value, prior, yoy, deltaPrior, deltaYoy: delta(value, yoy),
    pctPrior: deltaPrior != null && prior ? (deltaPrior / Math.abs(prior)) * 100 : null,
  }
}

export type Tone = 'good' | 'bad' | 'neutral'

/** Colour a change against catalog.direction. neutral is never good or bad. */
export function deltaTone(direction: Direction, change: number | null): Tone {
  if (change == null || change === 0 || direction === 'neutral') return 'neutral'
  if (direction === 'lower_is_better') return change < 0 ? 'good' : 'bad'
  return change > 0 ? 'good' : 'bad'
}

export function latestKpiMonth(asOf: string): string {
  return asOf.slice(0, 7)
}
