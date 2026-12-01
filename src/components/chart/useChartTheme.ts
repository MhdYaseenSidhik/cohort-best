import { useEffect, useState } from 'react'

export interface ChartColors {
  text: string; text2: string; grid: string; surface: string; border: string
  accent: string; actual: string; shutdown: string; shutdownSoft: string
  success: string; danger: string; info: string; warning: string
  series: string[]
  /** Coarse pointer or phone width: chart controls get 40px touch targets. */
  touch: boolean
}

const TOUCH_QUERY = '(pointer: coarse), (max-width: 767px)'

const read = (): ChartColors => {
  const s = getComputedStyle(document.documentElement)
  const g = (n: string) => s.getPropertyValue(`--${n}`).trim()
  return {
    text: g('text-1'), text2: g('text-3'), grid: g('chart-grid'), surface: g('surface-1'), border: g('border-strong'),
    accent: g('accent'), actual: g('chart-actual'), shutdown: g('shutdown'), shutdownSoft: g('shutdown-soft'),
    success: g('success'), danger: g('danger'), info: g('info'), warning: g('warning'),
    series: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => g(`series-${i}`)),
    touch: !!window.matchMedia?.(TOUCH_QUERY).matches,
  }
}

/** Chart colours come from the CSS tokens and refresh when data-theme changes. */
export function useChartColors(): ChartColors {
  const [c, setC] = useState<ChartColors>(read)
  useEffect(() => {
    const obs = new MutationObserver(() => setC(read()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    const on = () => setC(read())
    mq?.addEventListener('change', on)
    const tq = window.matchMedia?.(TOUCH_QUERY)
    tq?.addEventListener('change', on)
    setC(read())
    return () => { obs.disconnect(); mq?.removeEventListener('change', on); tq?.removeEventListener('change', on) }
  }, [])
  return c
}
