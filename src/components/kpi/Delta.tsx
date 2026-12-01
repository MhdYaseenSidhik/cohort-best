import { ArrowDownRight, ArrowRightLeft, ArrowUpRight } from 'lucide-react'
import { formatKpiValue, formatPct } from '../../data/format'
import { deltaTone } from '../../data/kpi'
import type { Direction } from '../../data/types'

const TONE = { good: 'text-success', bad: 'text-danger', neutral: 'text-t3' } as const

/** Change vs a reference month, coloured against catalog.direction (neutral is never green or red). */
export function Delta({ change, base, direction, uom, label }: { change: number | null; base?: number | null; direction: Direction; uom: string; label: string }) {
  if (change == null) return <span className="text-xs text-t3">{label}: n/a</span>
  const tone = deltaTone(direction, change)
  const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : ArrowRightLeft
  const pct = base ? (change / Math.abs(base)) * 100 : null
  const sign = change > 0 ? '+' : ''
  const text = uom === 'INR' || uom === 'PCT' || uom === 'DAYS' || uom === 'RATIO' ? formatKpiValue(change, uom) : formatKpiValue(change, uom)
  return (
    <span data-tone={tone} className={`num inline-flex items-center gap-1 text-xs font-medium ${TONE[tone]}`}>
      <Icon size={14} aria-hidden />
      {sign}{text}{pct != null && uom !== 'PCT' ? ` (${sign}${formatPct(pct)})` : ''}
      <span className="font-normal text-t3">{label}</span>
    </span>
  )
}
