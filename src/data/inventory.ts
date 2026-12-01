import { ALL, plantMatches } from './filters'
import type { Filters } from './filters'
import type { InventorySummaryRow, MaterialRow, ReorderRow } from './types'

type Dimensional = { plantId: string; materialGroup: string; materialType: string; criticality: string }

export function matchesFilters<T extends Dimensional>(r: T, f: Filters): boolean {
  return (
    plantMatches(r.plantId, f) &&
    (f.type === ALL || r.materialType === f.type) &&
    (f.group === ALL || r.materialGroup === f.group) &&
    (f.crit === ALL || r.criticality === f.crit)
  )
}

export const filterSummary = (rows: InventorySummaryRow[], f: Filters) => rows.filter((r) => matchesFilters(r, f))
export const filterMaterials = (rows: MaterialRow[], f: Filters) => rows.filter((r) => matchesFilters(r, f))

/** Quantity sums are always per unit of measure; units are never added together. */
export function sumByUom<T extends { uom: string }>(rows: T[], pick: (r: T) => number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of rows) out[r.uom] = (out[r.uom] ?? 0) + pick(r)
  return out
}

export function unitsPresent(rows: { uom: string }[]): string[] {
  return [...new Set(rows.map((r) => r.uom))].sort()
}

export interface BreakdownRow { key: string; materials: number; valueInr: number; qtyByUom: Record<string, number> }

export type BreakdownDim = 'inventoryStatus' | 'criticality' | 'abcClass' | 'movementClass' | 'materialType' | 'materialGroup'

/** Value and counts by a dimension (inventory_summary.json); quantity kept per unit. */
export function breakdown(rows: InventorySummaryRow[], dim: BreakdownDim): BreakdownRow[] {
  const map = new Map<string, BreakdownRow>()
  for (const r of rows) {
    const key = r[dim]
    const e = map.get(key) ?? { key, materials: 0, valueInr: 0, qtyByUom: {} }
    e.materials += r.materials
    e.valueInr += r.valueInr
    e.qtyByUom[r.uom] = (e.qtyByUom[r.uom] ?? 0) + r.availableQty
    map.set(key, e)
  }
  return [...map.values()].sort((a, b) => b.valueInr - a.valueInr)
}

export function countByStatus(rows: MaterialRow[], status: string): number {
  return rows.filter((r) => r.inventoryStatus === status).length
}

const PRIORITY_ORDER: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }
const CRIT_ORDER: Record<string, number> = { VITAL: 0, ESSENTIAL: 1, DESIRABLE: 2 }

/** Top alerts: HIGH priority reorders, VITAL first, then by value. */
export function topAlerts(rows: ReorderRow[], limit = 5): ReorderRow[] {
  return rows
    .filter((r) => r.priority === 'HIGH')
    .sort((a, b) => (CRIT_ORDER[a.criticality] ?? 9) - (CRIT_ORDER[b.criticality] ?? 9) || b.estimatedValueInr - a.estimatedValueInr)
    .slice(0, limit)
}

export function sortReorder(rows: ReorderRow[]): ReorderRow[] {
  return [...rows].sort(
    (a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9) || a.recommendedPrDate.localeCompare(b.recommendedPrDate) || b.estimatedValueInr - a.estimatedValueInr,
  )
}

export interface ReorderTotals { count: number; valueInr: number; qtyByUom: Record<string, number> }
export function reorderTotals(rows: ReorderRow[]): ReorderTotals {
  return {
    count: rows.length,
    valueInr: rows.reduce((a, r) => a + r.estimatedValueInr, 0),
    qtyByUom: sumByUom(rows, (r) => r.recommendedQty),
  }
}

export interface GroupRow { group: string; uom: string; materials: number; qty: number; valueInr: number }
export function groupTable(rows: MaterialRow[]): GroupRow[] {
  const map = new Map<string, GroupRow>()
  for (const r of rows) {
    const e = map.get(r.materialGroup) ?? { group: r.materialGroup, uom: r.uom, materials: 0, qty: 0, valueInr: 0 }
    e.materials += 1
    e.qty += r.availableQty
    e.valueInr += r.valueInr
    map.set(r.materialGroup, e)
  }
  return [...map.values()].sort((a, b) => b.valueInr - a.valueInr)
}
