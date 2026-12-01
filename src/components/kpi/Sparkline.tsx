import { useChartColors } from '../chart/useChartTheme'

/** Tiny inline SVG trend; colours come from tokens. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const c = useChartColors()
  if (values.length < 2) return null
  const w = 120
  const h = 28
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(' ')
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} className="h-7 w-full max-w-[120px]" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={c.accent} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
