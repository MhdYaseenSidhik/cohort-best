import { describe, expect, it } from 'vitest'
import { breakdown, countByStatus, groupTable, matchesFilters, reorderTotals, sortReorder, sumByUom, topAlerts } from '../inventory'
import { DEFAULT_FILTERS } from '../filters'
import { filterPlan, planByGroup, planByMonth } from '../plan'
import { schemaMismatch } from '../loader'
import type { InventorySummaryRow, Manifest, MaterialRow, PlanRow, ReorderRow } from '../types'

const rr = (id: string, priority: string, criticality: string, value: number, uom = 'EA', qty = 10): ReorderRow => ({
  recommendationId: id, materialId: id, plantId: 'P', materialGroup: 'G', materialType: 'ZSPR', uom, criticality, priority,
  recommendedPrDate: '2025-12-31', recommendedQty: qty, estimatedValueInr: value, availableQty: 0, openPrQty: 0, openPoQty: 0,
  safetyStockQty: 0, reorderPointQty: 0, reason: '', shutdownId: null,
})

describe('alerts and reorder', () => {
  const rows = [rr('a', 'HIGH', 'DESIRABLE', 500), rr('b', 'HIGH', 'VITAL', 100), rr('c', 'LOW', 'VITAL', 900), rr('d', 'HIGH', 'VITAL', 300)]
  it('lists HIGH priority only, VITAL first then by value', () => {
    expect(topAlerts(rows).map((r) => r.materialId)).toEqual(['d', 'b', 'a'])
    expect(topAlerts(rows, 1)).toHaveLength(1)
  })
  it('sorts by priority', () => {
    expect(sortReorder(rows).map((r) => r.priority)).toEqual(['HIGH', 'HIGH', 'HIGH', 'LOW'])
  })
  it('totals quantity per unit and value in INR', () => {
    const t = reorderTotals([rr('a', 'HIGH', 'VITAL', 10, 'EA', 5), rr('b', 'HIGH', 'VITAL', 20, 'SET', 7), rr('c', 'HIGH', 'VITAL', 30, 'EA', 1)])
    expect(t).toEqual({ count: 3, valueInr: 60, qtyByUom: { EA: 6, SET: 7 } })
    expect(sumByUom([{ uom: 'L', v: 2 }, { uom: 'L', v: 3 }], (r) => r.v)).toEqual({ L: 5 })
  })
})

const s = (over: Partial<InventorySummaryRow>): InventorySummaryRow => ({
  plantId: 'P', materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', criticality: 'VITAL', movementClass: 'ACTIVE',
  inventoryStatus: 'NORMAL', abcClass: 'A', materials: 1, availableQty: 10, valueInr: 100, ...over,
})

describe('inventory breakdown and filters', () => {
  const rows = [s({}), s({ uom: 'SET', availableQty: 4, valueInr: 50 }), s({ inventoryStatus: 'UNDERSTOCK', materials: 2, valueInr: 400 })]
  it('keeps quantity per unit and sorts by value', () => {
    const b = breakdown(rows, 'inventoryStatus')
    expect(b[0]).toMatchObject({ key: 'UNDERSTOCK', materials: 2, valueInr: 400 })
    expect(b[1].qtyByUom).toEqual({ EA: 10, SET: 4 })
  })
  it('applies plant (All plants sums real plants), type, group and criticality', () => {
    const f = DEFAULT_FILTERS
    expect(matchesFilters(s({}), f)).toBe(true)
    expect(matchesFilters(s({}), { ...f, plant: 'Q' })).toBe(false)
    expect(matchesFilters(s({}), { ...f, type: 'ZSPN' })).toBe(false)
    expect(matchesFilters(s({}), { ...f, group: 'G1', crit: 'VITAL' })).toBe(true)
    expect(matchesFilters(s({}), { ...f, crit: 'DESIRABLE' })).toBe(false)
  })
  it('counts statuses and builds the group table', () => {
    const m = (id: string, g: string, st: string, v: number): MaterialRow => ({ materialId: id, plantId: 'P', description: '', materialGroup: g, materialType: 'ZSPR', uom: 'EA', criticality: 'VITAL', abcClass: 'A', xyzClass: 'X', movementClass: 'ACTIVE', inventoryStatus: st, availableQty: 1, valueInr: v, daysOnHand: 1, daysSinceLastConsumption: 0, safetyStockQty: 0, reorderPointQty: 0, maxStockQty: 0, trailing12mDemandQty: 0 })
    const mats = [m('a', 'G1', 'UNDERSTOCK', 5), m('b', 'G1', 'NORMAL', 7), m('c', 'G2', 'UNDERSTOCK', 20)]
    expect(countByStatus(mats, 'UNDERSTOCK')).toBe(2)
    expect(groupTable(mats).map((g) => [g.group, g.materials, g.valueInr])).toEqual([['G2', 1, 20], ['G1', 2, 12]])
  })
})

const p = (month: string, group: string, plan: number, po: number, shutdown = false): PlanRow => ({
  month, plantId: 'P', materialGroup: group, materialType: 'ZSPR', shutdownDriven: shutdown, planValueInr: plan, actualPoValueInr: po, actualGrValueInr: po, varianceInr: plan - po, variancePct: null,
})
describe('plan vs actual', () => {
  const rows = [p('2025-01', 'G1', 100, 80), p('2025-01', 'G2', 0, 10), p('2025-02', 'G1', 100, 120, true)]
  it('filters by month range, group and shutdown flag', () => {
    expect(filterPlan(rows, { ...DEFAULT_FILTERS, from: '2025-02' })).toHaveLength(1)
    expect(filterPlan(rows, { ...DEFAULT_FILTERS, group: 'G2' })).toHaveLength(1)
    expect(filterPlan(rows, DEFAULT_FILTERS, true)).toHaveLength(1)
  })
  it('aggregates and leaves variance % null when plan is 0', () => {
    expect(planByMonth(rows)[0]).toMatchObject({ key: '2025-01', plan: 100, po: 90, variance: 10 })
    expect(planByGroup(rows).find((g) => g.key === 'G2')?.variancePct).toBeNull()
    expect(planByGroup(rows).find((g) => g.key === 'G1')?.variancePct).toBeCloseTo(0)
  })
})

describe('schema version check', () => {
  it('names the mismatch instead of guessing', () => {
    expect(schemaMismatch({ schemaVersion: 4 } as Manifest)).toBeNull()
    expect(schemaMismatch({ schemaVersion: 3 } as Manifest)).toMatch(/schemaVersion 3.*version 4/)
  })
})
