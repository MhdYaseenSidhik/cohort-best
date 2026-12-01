import { ALL, inMonthRange } from './filters'
import type { Filters } from './filters'
import type { PlanRow } from './types'

export function filterPlan(rows: PlanRow[], f: Filters, shutdownOnly = false): PlanRow[] {
  return rows.filter(
    (r) =>
      (f.plant === ALL || r.plantId === f.plant) &&
      (f.type === ALL || r.materialType === f.type) &&
      (f.group === ALL || r.materialGroup === f.group) &&
      inMonthRange(r.month, f) &&
      (!shutdownOnly || r.shutdownDriven),
  )
}

export interface PlanAgg { key: string; plan: number; po: number; gr: number; variance: number; variancePct: number | null }

function aggregate(rows: PlanRow[], keyOf: (r: PlanRow) => string): PlanAgg[] {
  const m = new Map<string, PlanAgg>()
  for (const r of rows) {
    const k = keyOf(r)
    const e = m.get(k) ?? { key: k, plan: 0, po: 0, gr: 0, variance: 0, variancePct: null }
    e.plan += r.planValueInr
    e.po += r.actualPoValueInr
    e.gr += r.actualGrValueInr
    e.variance += r.varianceInr
    m.set(k, e)
  }
  // variance % is recomputed from the summed plan; null when plan is 0
  return [...m.values()].map((e) => ({ ...e, variancePct: e.plan ? (e.variance / e.plan) * 100 : null }))
}

export const planByMonth = (rows: PlanRow[]) => aggregate(rows, (r) => r.month).sort((a, b) => a.key.localeCompare(b.key))
export const planByGroup = (rows: PlanRow[]) => aggregate(rows, (r) => r.materialGroup).sort((a, b) => b.plan - a.plan)
export const planByPlant = (rows: PlanRow[]) => aggregate(rows, (r) => r.plantId).sort((a, b) => b.plan - a.plan)
