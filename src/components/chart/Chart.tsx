import ReactECharts from 'echarts-for-react'
import { useRef } from 'react'
import { Minus, MoveLeft, MoveRight, Plus, RotateCcw } from 'lucide-react'
import { useChartColors } from './useChartTheme'
import type { ChartColors } from './useChartTheme'

interface ZoomState { start: number; end: number }
interface ZoomInstance { getOption: () => { dataZoom?: ZoomState[] }; dispatchAction: (a: Record<string, unknown>) => void }

/** Date-range slider: 40px tall with a 40px handle on touch, 20px with a 20px handle with a mouse. */
export const sliderZoom = (c: ChartColors, extra: Record<string, unknown> = {}) => ({
  type: 'slider', height: c.touch ? 40 : 20, bottom: 8, handleSize: c.touch ? 40 : 20, borderColor: c.border, textStyle: { color: c.text2 }, ...extra,
})

/** Apache ECharts wrapper. `build` receives the token colours so charts follow both themes.
 *  `zoomControls` adds a keyboard-operable toolbar (pan, zoom, reset) for charts with a dataZoom slider. */
export function Chart({ build, height = 320, label, zoomControls = false }: { build: (c: ChartColors) => Record<string, unknown>; height?: number; label: string; zoomControls?: boolean }) {
  const colors = useChartColors()
  const option = build(colors)
  const ref = useRef<{ getEchartsInstance: () => ZoomInstance } | null>(null)
  const apply = (fn: (z: ZoomState) => ZoomState) => {
    const inst = ref.current?.getEchartsInstance()
    const z = inst?.getOption().dataZoom?.[0]
    if (!inst || !z) return
    const next = fn({ start: z.start, end: z.end })
    inst.dispatchAction({ type: 'dataZoom', start: Math.max(0, next.start), end: Math.min(100, next.end) })
  }
  const pan = (dir: -1 | 1) => apply((z) => {
    const step = (z.end - z.start) / 4 * dir
    const s = Math.min(Math.max(z.start + step, 0), 100 - (z.end - z.start))
    return { start: s, end: s + (z.end - z.start) }
  })
  const zoom = (factor: number) => apply((z) => {
    const mid = (z.start + z.end) / 2
    const half = Math.min(50, Math.max(1, ((z.end - z.start) / 2) * factor))
    return { start: mid - half, end: mid + half }
  })
  const reset = () => apply(() => ({ start: 0, end: 100 }))
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!zoomControls) return
    const map: Record<string, () => void> = { ArrowLeft: () => pan(-1), ArrowRight: () => pan(1), '+': () => zoom(0.5), '=': () => zoom(0.5), '-': () => zoom(2), Home: reset }
    const fn = map[e.key]
    if (fn) { e.preventDefault(); fn() }
  }
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        role="img"
        aria-label={zoomControls ? `${label}. Focus the chart and use the arrow keys to pan, plus and minus to zoom, Home to reset.` : label}
        tabIndex={zoomControls ? 0 : undefined}
        onKeyDown={onKeyDown}
        style={{ height }}
        className="w-full min-w-0 rounded-sm"
      >
        <ReactECharts
          ref={ref as never}
          option={{
            backgroundColor: 'transparent',
            textStyle: { color: colors.text2, fontFamily: 'inherit' },
            animationDuration: 200,
            ...option,
          }}
          notMerge
          style={{ height: '100%', width: '100%' }}
          opts={{ renderer: 'canvas' }}
        />
      </div>
      {zoomControls && (
        <div role="group" aria-label="Date range controls" className="flex flex-wrap items-center gap-2">
          <ZoomButton label="Pan earlier" onClick={() => pan(-1)}><MoveLeft size={16} aria-hidden /></ZoomButton>
          <ZoomButton label="Pan later" onClick={() => pan(1)}><MoveRight size={16} aria-hidden /></ZoomButton>
          <ZoomButton label="Zoom in" onClick={() => zoom(0.5)}><Plus size={16} aria-hidden /></ZoomButton>
          <ZoomButton label="Zoom out" onClick={() => zoom(2)}><Minus size={16} aria-hidden /></ZoomButton>
          <ZoomButton label="Reset range" onClick={reset}><RotateCcw size={16} aria-hidden /></ZoomButton>
        </div>
      )}
    </div>
  )
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex size-c-lg items-center justify-center rounded-sm border border-line-strong bg-s1 text-t2 transition-colors hover:bg-s2 hover:text-t1 active:translate-y-px md:size-c-md"
    >
      {children}
    </button>
  )
}

export const axisCommon = (c: ChartColors) => ({
  axisLine: { lineStyle: { color: c.border } },
  axisTick: { show: false },
  axisLabel: { color: c.text2, fontSize: 12 },
  splitLine: { lineStyle: { color: c.grid } },
})

export const tooltipCommon = (c: ChartColors) => ({
  trigger: 'axis' as const,
  backgroundColor: c.surface,
  borderColor: c.border,
  textStyle: { color: c.text, fontSize: 12 },
  confine: true,
})

/** markArea data that shades shutdown runs on a category x-axis. */
export function shutdownAreas(runs: [string, string][], c: ChartColors, name = 'Planned shutdown'): Record<string, unknown> {
  return {
    silent: true,
    itemStyle: { color: c.shutdownSoft, borderColor: c.shutdown, borderWidth: 0 },
    label: { show: false },
    data: runs.map(([a, b]) => [{ name, xAxis: a }, { xAxis: b }]),
  }
}
