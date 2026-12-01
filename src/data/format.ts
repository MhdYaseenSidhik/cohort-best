const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const CRORE = 10_000_000
const LAKH = 100_000

/** Indian INR short form: ₹1.25 Cr, ₹4.3 L, ₹12,500. */
export function formatInr(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return '—'
  const sign = v < 0 ? '-' : ''
  const a = Math.abs(v)
  if (a >= CRORE) return `${sign}₹${nf2.format(a / CRORE)} Cr`
  if (a >= LAKH) return `${sign}₹${nf1.format(a / LAKH)} L`
  return `${sign}₹${nf0.format(a)}`
}

/** Full INR value for tooltips: ₹4,76,79,76,378. */
export function formatInrFull(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return '—'
  return `${v < 0 ? '-' : ''}₹${nf2.format(Math.abs(v))}`
}

export function formatQty(v: number | null | undefined, uom?: string): string {
  if (v == null || Number.isNaN(v)) return '—'
  return uom ? `${nf0.format(v)} ${uom}` : nf0.format(v)
}

export function formatNum(v: number | null | undefined, digits = 1): string {
  if (v == null || Number.isNaN(v)) return '—'
  return digits === 0 ? nf0.format(v) : digits === 2 ? nf2.format(v) : nf1.format(v)
}

/** Percent with one decimal; input already in percent units (12.3 -> 12.3%). */
export function formatPct(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return '—'
  return `${nf1.format(v)}%`
}

/** Fraction to percent with one decimal (0.1201 -> 12.0%). */
export function formatFractionPct(v: number | null | undefined): string {
  return v == null ? '—' : formatPct(v * 100)
}

export function formatKpiValue(v: number, uom: string): string {
  switch (uom) {
    case 'INR': return formatInr(v)
    case 'PCT': return formatPct(v)
    case 'DAYS': return `${nf1.format(v)} d`
    case 'RATIO': return `${nf2.format(v)}×`
    case 'QTY':
    case 'COUNT': return nf0.format(v)
    default: return nf2.format(v)
  }
}

export function formatKpiFull(v: number, uom: string): string {
  return uom === 'INR' ? formatInrFull(v) : formatKpiValue(v, uom)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]
  return d ? `${d} ${mon} ${y}` : `${mon} ${y}`
}

export function formatMonth(ym: string): string {
  return formatDate(ym + '-00').replace(/^0 /, '')
}

export function titleCase(code: string): string {
  return code.toLowerCase().split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}
