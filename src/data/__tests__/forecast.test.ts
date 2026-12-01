import { describe, expect, it } from 'vitest'
import { backtestMonthly, forecastDailyForUnit, forecastForMaterial, forecastMonthsForUnit, horizonEnd, horizonLabel, horizonTotalsByUom, totalsBy } from '../forecast'
import { dailySeries, lastNDays, monthlyTotals, movingAverage, rangeStats, selectConsumption, shutdownRuns } from '../consumption'
import type { Forecast, ForecastTotal } from '../types'

const t = (materialId: string, group: string, uom: string, days: number, predicted: number): ForecastTotal =>
  ({ seriesId: materialId, materialId, plantId: 'P', materialGroup: group, materialType: 'ZSPR', uom, days, predicted })

const totals = [
  t('A', 'G1', 'EA', 90, 100), t('B', 'G1', 'EA', 90, 50), t('C', 'G2', 'SET', 90, 7),
  t('A', 'G1', 'EA', 180, 210), t('B', 'G1', 'EA', 180, 90), t('C', 'G2', 'SET', 180, 15),
]

describe('horizon filtering', () => {
  it('sums only the rows of the chosen horizon, per unit', () => {
    expect(horizonTotalsByUom(totals, 90)).toEqual({ EA: 150, SET: 7 })
    expect(horizonTotalsByUom(totals, 180)).toEqual({ EA: 300, SET: 15 })
    expect(horizonTotalsByUom(totals, 365)).toEqual({})
  })
  it('groups totals by group and unit without adding units', () => {
    const rows = totalsBy(totals, 90, 'materialGroup', { type: 'ALL', group: 'ALL' })
    expect(rows).toEqual([
      { key: 'G1', uom: 'EA', predicted: 150, materials: 2 },
      { key: 'G2', uom: 'SET', predicted: 7, materials: 1 },
    ])
    expect(totalsBy(totals, 90, 'materialGroup', { type: 'ALL', group: 'G2' })).toHaveLength(1)
  })
  it('labels horizons in months and computes the last covered date', () => {
    expect(horizonLabel(90)).toBe('3 months')
    expect(horizonLabel(365)).toBe('12 months')
    expect(horizonEnd('2026-01-01', 90)).toBe('2026-03-31')
    expect(horizonEnd('2026-01-01', 365)).toBe('2026-12-31')
  })
})

const fc = {
  forecastFrom: '2026-01-01',
  byGroupDay: [
    { plantId: 'P', materialGroup: 'G1', uom: 'EA', date: '2026-01-30', dayAhead: 30, predicted: 5 },
    { plantId: 'P', materialGroup: 'G2', uom: 'EA', date: '2026-01-30', dayAhead: 30, predicted: 3 },
    { plantId: 'P', materialGroup: 'G1', uom: 'SET', date: '2026-01-30', dayAhead: 30, predicted: 1 },
    { plantId: 'P', materialGroup: 'G1', uom: 'EA', date: '2026-02-01', dayAhead: 32, predicted: 4 },
    { plantId: 'P', materialGroup: 'G1', uom: 'EA', date: '2026-05-01', dayAhead: 121, predicted: 9 },
  ],
} as unknown as Forecast

describe('daily and monthly forecast selectors', () => {
  it('limits to the horizon and a single unit', () => {
    expect(forecastDailyForUnit(fc, 'EA', 90, 'ALL')).toEqual([{ date: '2026-01-30', value: 8 }, { date: '2026-02-01', value: 4 }])
    expect(forecastDailyForUnit(fc, 'EA', 30, 'G1')).toEqual([{ date: '2026-01-30', value: 5 }])
    expect(forecastDailyForUnit(fc, 'SET', 90, 'ALL')).toEqual([{ date: '2026-01-30', value: 1 }])
  })
  it('flags a partial month by its forecast days', () => {
    const m = forecastMonthsForUnit(fc, 'EA', 90, 'ALL')
    expect(m.map((x) => x.month)).toEqual(['2026-01', '2026-02'])
    expect(m[0]).toMatchObject({ predicted: 8, days: 1, partial: true })
  })
  it('returns one material rows with its band inside the horizon', () => {
    const rows = [
      { materialId: 'A', dayAhead: 2, date: 'd2', predicted: 2, lower: 1, upper: 3 },
      { materialId: 'A', dayAhead: 1, date: 'd1', predicted: 1, lower: 0, upper: 2 },
      { materialId: 'A', dayAhead: 91, date: 'd91', predicted: 9, lower: 8, upper: 10 },
      { materialId: 'B', dayAhead: 1, date: 'd1', predicted: 5, lower: 4, upper: 6 },
    ] as never
    expect(forecastForMaterial(rows, 'A', 90)).toEqual([
      { date: 'd1', value: 1, lower: 0, upper: 2 },
      { date: 'd2', value: 2, lower: 1, upper: 3 },
    ])
  })
  it('sums backtest days into months', () => {
    expect(backtestMonthly([{ date: '2025-01-01', actual: 1, predicted: 2 }, { date: '2025-01-02', actual: 3, predicted: 4 }, { date: '2025-02-01', actual: 5, predicted: 6 }]))
      .toEqual([{ month: '2025-01', actual: 4, predicted: 6 }, { month: '2025-02', actual: 5, predicted: 6 }])
  })
})

const rows = [
  { date: '2025-01-01', plantId: 'P', materialId: 'A', materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', netConsumption: 10 },
  { date: '2025-01-01', plantId: 'P', materialId: 'B', materialGroup: 'G2', materialType: 'ZSPN', uom: 'EA', netConsumption: 5 },
  { date: '2025-01-01', plantId: 'P', materialId: 'C', materialGroup: 'G3', materialType: 'ZSPR', uom: 'L', netConsumption: 99 },
  { date: '2025-01-02', plantId: 'P', materialId: 'A', materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', netConsumption: 20 },
]

describe('consumption selectors', () => {
  it('never mixes units and honours type, group and material', () => {
    expect(dailySeries(selectConsumption(rows, { uom: 'EA', type: 'ALL', group: 'ALL', material: 'ALL' }))).toEqual([{ date: '2025-01-01', value: 15 }, { date: '2025-01-02', value: 20 }])
    expect(selectConsumption(rows, { uom: 'EA', type: 'ZSPR', group: 'ALL', material: 'ALL' })).toHaveLength(2)
    expect(selectConsumption(rows, { uom: 'EA', type: 'ALL', group: 'G2', material: 'ALL' })).toHaveLength(1)
    expect(selectConsumption(rows, { uom: 'EA', type: 'ALL', group: 'ALL', material: 'Z' })).toHaveLength(0)
  })
  it('computes 3-day moving average, monthly totals and range stats', () => {
    const p = [1, 2, 3, 4].map((v, i) => ({ date: `2025-01-0${i + 1}`, value: v }))
    expect(movingAverage(p, 3)).toEqual([null, null, 2, 3])
    expect(monthlyTotals(p)).toEqual([{ month: '2025-01', value: 10, days: 4 }])
    expect(rangeStats(p)).toMatchObject({ total: 10, avg: 2.5, days: 4, peak: { date: '2025-01-04', value: 4 } })
    expect(rangeStats([]).peak).toBeNull()
    expect(lastNDays(p, 2).map((x) => x.value)).toEqual([3, 4])
  })
  it('turns shutdown dates into contiguous runs for shading', () => {
    const axis = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6']
    expect(shutdownRuns(axis, new Set(['d2', 'd3', 'd5', 'd6']))).toEqual([['d2', 'd3'], ['d5', 'd6']])
    expect(shutdownRuns(axis, new Set())).toEqual([])
  })
})
