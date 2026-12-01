import { describe, expect, it } from 'vitest'
import { formatFractionPct, formatInr, formatInrFull, formatKpiValue, formatPct, formatQty } from '../format'

describe('INR formatting (lakh / crore)', () => {
  it('uses crore at 1 Cr and above', () => {
    expect(formatInr(12_500_000)).toBe('₹1.25 Cr')
    expect(formatInr(4_767_976_378.26)).toBe('₹476.80 Cr')
  })
  it('uses lakh between 1 L and 1 Cr', () => {
    expect(formatInr(430_000)).toBe('₹4.3 L')
  })
  it('uses grouped rupees below a lakh and handles negatives and null', () => {
    expect(formatInr(12_500)).toBe('₹12,500')
    expect(formatInr(-52_831_490.6)).toBe('-₹5.28 Cr')
    expect(formatInr(null)).toBe('—')
  })
  it('gives the full Indian-grouped value for tooltips', () => {
    expect(formatInrFull(47_679_763.5)).toBe('₹4,76,79,763.50')
  })
})

describe('quantities and percentages', () => {
  it('keeps the unit with the quantity', () => {
    expect(formatQty(1_443_314, 'EA')).toBe('14,43,314 EA')
  })
  it('shows percentages with one decimal', () => {
    expect(formatPct(12.04)).toBe('12.0%')
    expect(formatFractionPct(0.0152)).toBe('1.5%')
  })
  it('formats KPI values by unit', () => {
    expect(formatKpiValue(43.6159, 'DAYS')).toBe('43.6 d')
    expect(formatKpiValue(7.4567, 'RATIO')).toBe('7.46×')
    expect(formatKpiValue(100, 'PCT')).toBe('100.0%')
  })
})
