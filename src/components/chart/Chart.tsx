import ReactECharts from 'echarts-for-react'
import { useChartColors } from './useChartTheme'
import type { ChartColors } from './useChartTheme'

/** Apache ECharts wrapper. `build` receives the token colours so charts follow both themes. */
export function Chart({ build, height = 320, label }: { build: (c: ChartColors) => Record<string, unknown>; height?: number; label: string }) {
  const colors = useChartColors()
  const option = build(colors)
  return (
    <div role="img" aria-label={label} style={{ height }} className="w-full min-w-0">
      <ReactECharts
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
