import { formatInr, formatInrFull, formatQty, titleCase } from '../../data/format'
import type { BreakdownRow } from '../../data/inventory'
import { axisCommon, Chart, tooltipCommon } from '../chart/Chart'
import { Panel } from '../ui/Panel'

const label = (k: string) => (/^[A-Z]{3,5}$/.test(k) && k !== 'ACTIVE' && !['VITAL'].includes(k) && k.length <= 4 ? k : titleCase(k))

/** Value (INR) by one dimension as a bar chart plus a small table; quantity is shown per unit for the chosen unit only. */
export function BreakdownPanel({ title, rows, uom }: { title: string; rows: BreakdownRow[]; uom: string }) {
  return (
    <Panel title={title} subtitle={`Value in INR; quantity in ${uom} only (units are never added).`}>
      <Chart
        height={Math.max(120, rows.length * 36 + 32)}
        label={`${title}: inventory value`}
        build={(c) => ({
          grid: { left: 8, right: 24, top: 8, bottom: 8, containLabel: true },
          tooltip: { ...tooltipCommon(c), trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (typeof v === 'number' ? formatInrFull(v) : '—') },
          xAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatInr(v) } },
          yAxis: { type: 'category', inverse: true, data: rows.map((r) => label(r.key)), ...axisCommon(c), splitLine: { show: false } },
          series: [{ type: 'bar', data: rows.map((r) => r.valueInr), itemStyle: { color: c.accent, borderRadius: [0, 4, 4, 0] }, barMaxWidth: 20 }],
        })}
      />
      <div className="overflow-x-auto rounded-md border border-line"><table className="w-full text-sm">
        <caption className="sr-only">{title}</caption>
        <thead><tr><th className="th">{title.replace('By ', '')}</th><th className="th text-right">Materials</th><th className="th text-right">Quantity ({uom})</th><th className="th text-right">Value</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="td">{label(r.key)}</td>
              <td className="td td-num">{r.materials}</td>
              <td className="td td-num">{r.qtyByUom[uom] != null ? formatQty(r.qtyByUom[uom], uom) : '—'}</td>
              <td className="td td-num" title={formatInrFull(r.valueInr)}>{formatInr(r.valueInr)}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Panel>
  )
}
