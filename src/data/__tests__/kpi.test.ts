import { describe, expect, it } from 'vitest'
import { deltaTone, kpiPlantKey, kpiSeries, kpiSnapshot, shiftMonth } from '../kpi'
import { DEFAULT_FILTERS, kpiFilteredByUnsupported, parseFilters, writeFilters } from '../filters'
import type { Kpis } from '../types'

const kpis: Kpis = {
  catalog: [{ code: 'X', label: 'X', uom: 'INR', direction: 'lower_is_better', definition: 'd' }],
  rows: [
    { month: '2024-12', plantId: 'P1', kpiCode: 'X', value: 100, scenario: 's' },
    { month: '2025-11', plantId: 'P1', kpiCode: 'X', value: 80, scenario: 's' },
    { month: '2025-12', plantId: 'P1', kpiCode: 'X', value: 60, scenario: 's' },
    { month: '2025-12', plantId: 'ALL_PLANTS', kpiCode: 'X', value: 999, scenario: 's' },
    { month: '2025-12', plantId: 'P2', kpiCode: 'X', value: 1, scenario: 's' },
  ],
}

describe('All plants rule for KPIs', () => {
  it('maps All plants to the published ALL_PLANTS rows, never a sum of plants', () => {
    expect(kpiPlantKey('ALL')).toBe('ALL_PLANTS')
    expect(kpiSeries(kpis, 'ALL', 'X')).toEqual([{ month: '2025-12', value: 999 }])
  })
  it('returns one plant only for a single-plant view', () => {
    expect(kpiSeries(kpis, 'P1', 'X').map((s) => s.value)).toEqual([100, 80, 60])
  })
})

describe('snapshots', () => {
  it('computes change vs prior month and same month last year', () => {
    const s = kpiSnapshot(kpiSeries(kpis, 'P1', 'X'), '2025-12')
    expect(s.value).toBe(60)
    expect(s.prior).toBe(80)
    expect(s.deltaPrior).toBe(-20)
    expect(s.yoy).toBe(100)
    expect(s.deltaYoy).toBe(-40)
    expect(s.pctPrior).toBeCloseTo(-25)
  })
  it('returns nulls when a month is missing', () => {
    const s = kpiSnapshot([{ month: '2025-12', value: 5 }], '2025-12')
    expect(s.prior).toBeNull()
    expect(s.deltaPrior).toBeNull()
  })
  it('shifts months across a year boundary', () => {
    expect(shiftMonth('2025-01', -1)).toBe('2024-12')
    expect(shiftMonth('2025-12', -12)).toBe('2024-12')
  })
})

describe('direction colouring', () => {
  it('lower_is_better: a fall is good, a rise is bad', () => {
    expect(deltaTone('lower_is_better', -1)).toBe('good')
    expect(deltaTone('lower_is_better', 1)).toBe('bad')
  })
  it('higher_is_better: a rise is good, a fall is bad', () => {
    expect(deltaTone('higher_is_better', 1)).toBe('good')
    expect(deltaTone('higher_is_better', -1)).toBe('bad')
  })
  it('neutral is never good or bad; zero and null are neutral', () => {
    expect(deltaTone('neutral', 5)).toBe('neutral')
    expect(deltaTone('neutral', -5)).toBe('neutral')
    expect(deltaTone('lower_is_better', 0)).toBe('neutral')
    expect(deltaTone('higher_is_better', null)).toBe('neutral')
  })
})

describe('filters in the URL', () => {
  it('round-trips filters through the query string and keeps other params', () => {
    const f = parseFilters('?plant=P1&group=FILTERS&h=90')
    expect(f.plant).toBe('P1')
    expect(f.group).toBe('FILTERS')
    expect(f.type).toBe('ALL')
    const out = writeFilters('?h=90', { ...DEFAULT_FILTERS, crit: 'VITAL', from: '2025-01' })
    expect(out).toContain('h=90')
    expect(out).toContain('crit=VITAL')
    expect(out).toContain('from=2025-01')
    expect(out).not.toContain('plant=')
  })
  it('flags filters that kpis.json cannot honour', () => {
    expect(kpiFilteredByUnsupported(DEFAULT_FILTERS)).toBe(false)
    expect(kpiFilteredByUnsupported({ ...DEFAULT_FILTERS, crit: 'VITAL' })).toBe(true)
    expect(kpiFilteredByUnsupported({ ...DEFAULT_FILTERS, plant: 'P1' })).toBe(false)
  })
})
