import { ALL } from './filters'
import type { ConsumptionRow } from './types'

export interface DayPoint { date: string; value: number }

export function consumptionUnits(rows: ConsumptionRow[]): string[] {
  return [...new Set(rows.map((r) => r.uom))].sort()
}

export interface ConsumptionQuery { uom: string; type: string; group: string; material: string }

/** Rows for one unit (units are never mixed), narrowed by type, group and material. */
export function selectConsumption(rows: ConsumptionRow[], q: ConsumptionQuery): ConsumptionRow[] {
  return rows.filter(
    (r) =>
      r.uom === q.uom &&
      (q.type === ALL || r.materialType === q.type) &&
      (q.group === ALL || r.materialGroup === q.group) &&
      (q.material === ALL || r.materialId === q.material),
  )
}

/** Daily total per date, ascending. */
export function dailySeries(rows: ConsumptionRow[]): DayPoint[] {
  const m = new Map<string, number>()
  for (const r of rows) m.set(r.date, (m.get(r.date) ?? 0) + r.netConsumption)
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }))
}

/** Trailing moving average over `window` days; null until a full window exists. */
export function movingAverage(points: DayPoint[], window: number): (number | null)[] {
  const out: (number | null)[] = []
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    sum += points[i].value
    if (i >= window) sum -= points[i - window].value
    out.push(i >= window - 1 ? sum / window : null)
  }
  return out
}

export function monthlyTotals(points: DayPoint[]): { month: string; value: number; days: number }[] {
  const m = new Map<string, { value: number; days: number }>()
  for (const p of points) {
    const k = p.date.slice(0, 7)
    const e = m.get(k) ?? { value: 0, days: 0 }
    e.value += p.value
    e.days += 1
    m.set(k, e)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, e]) => ({ month, ...e }))
}

export function rangeStats(points: DayPoint[]): { total: number; avg: number; peak: DayPoint | null; days: number } {
  if (!points.length) return { total: 0, avg: 0, peak: null, days: 0 }
  const total = points.reduce((a, p) => a + p.value, 0)
  const peak = points.reduce((a, p) => (p.value > a.value ? p : a), points[0])
  return { total, avg: total / points.length, peak, days: points.length }
}

export function clipRange(points: DayPoint[], from: string, to: string): DayPoint[] {
  return points.filter((p) => (!from || p.date >= from) && (!to || p.date <= to))
}

export function lastNDays(points: DayPoint[], n: number): DayPoint[] {
  return points.slice(Math.max(0, points.length - n))
}

/** Contiguous [start, end] runs of dates that are in `dates` (for shading), over an ordered axis. */
export function shutdownRuns(axis: string[], dates: Set<string>): [string, string][] {
  const runs: [string, string][] = []
  let start: string | null = null
  let prev = ''
  for (const d of axis) {
    if (dates.has(d)) {
      if (start === null) start = d
      prev = d
    } else if (start !== null) {
      runs.push([start, prev])
      start = null
    }
  }
  if (start !== null) runs.push([start, prev])
  return runs
}
