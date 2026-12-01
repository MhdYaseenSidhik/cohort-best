import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { axisCommon, Chart, tooltipCommon } from '../components/chart/Chart'
import { DataTable } from '../components/ui/DataTable'
import { EmptyBlock, Gate } from '../components/ui/States'
import { Notice, PageHeader, Panel } from '../components/ui/Panel'
import { formatInr, formatInrFull, formatMonth, formatPct, titleCase } from '../data/format'
import { filterPlan, planByGroup, planByMonth, planByPlant } from '../data/plan'
import type { PlanAgg } from '../data/plan'
import { useDataset } from '../state/useDataset'
import { useFilters } from '../state/useFilters'

const inr = (v: number) => <span title={formatInrFull(v)}>{formatInr(v)}</span>

function aggColumns(keyLabel: string, fmtKey: (k: string) => string): ColumnDef<PlanAgg, any>[] {
  return [
    { id: 'key', header: keyLabel, accessorFn: (r) => r.key, cell: (c) => fmtKey(c.row.original.key) },
    { id: 'plan', header: 'Plan', accessorFn: (r) => r.plan, meta: { numeric: true }, cell: (c) => inr(c.row.original.plan) },
    { id: 'po', header: 'PO', accessorFn: (r) => r.po, meta: { numeric: true }, cell: (c) => inr(c.row.original.po) },
    { id: 'gr', header: 'GR', accessorFn: (r) => r.gr, meta: { numeric: true }, cell: (c) => inr(c.row.original.gr) },
    { id: 'var', header: 'Variance', accessorFn: (r) => r.variance, meta: { numeric: true }, cell: (c) => inr(c.row.original.variance) },
    { id: 'pct', header: 'Variance %', accessorFn: (r) => r.variancePct ?? 0, meta: { numeric: true }, cell: (c) => (c.row.original.variancePct == null ? 'n/a' : formatPct(c.row.original.variancePct)) },
  ]
}

export default function PlanPage() {
  const data = useDataset('plan_vs_actual')
  const [f, , reset] = useFilters()
  const [shutdownOnly, setShutdownOnly] = useState(false)
  const gc = useMemo(() => aggColumns('Material group', titleCase), [])
  const pc = useMemo(() => aggColumns('Plant', (k) => k), [])
  return (
    <>
      <PageHeader title="Plan versus actual" description="Business plan, purchase-order and goods-receipt value by month, plant and material group. All figures are INR value, not quantity." />
      <Gate state={data} label="plan vs actual">
        {(d) => {
          const rows = filterPlan(d.rows, f, shutdownOnly)
          const months = planByMonth(rows)
          return (
            <>
              <Notice tone="info" title="Value-based.">{d.note ?? 'Plan, PO and goods-receipt figures are monetary (INR).'}</Notice>
              <label className="flex h-c-lg items-center gap-2 text-sm md:h-c-md"><input type="checkbox" checked={shutdownOnly} onChange={(e) => setShutdownOnly(e.target.checked)} className="size-4 accent-[var(--accent)]" />Shutdown-driven only</label>
              {rows.length === 0 ? <EmptyBlock title="No plan rows match" hint="plan_vs_actual.json covers 2024-01 to 2025-12. Widen the month range or reset the filters." onReset={reset} /> : (
                <>
                  <Panel title="Plan, PO and GR by month" subtitle="Bars: plan, PO and GR value. Line: variance (plan minus actual PO, as published).">
                    <Chart label="Plan, PO, GR and variance by month" height={340} build={(c) => ({
                      grid: { left: 8, right: 16, top: 40, bottom: 24, containLabel: true },
                      legend: { top: 0, textStyle: { color: c.text2 } },
                      tooltip: { ...tooltipCommon(c), valueFormatter: (v: unknown) => (typeof v === 'number' ? formatInrFull(v) : '—') },
                      xAxis: { type: 'category', data: months.map((m) => m.key), ...axisCommon(c), axisLabel: { color: c.text2, hideOverlap: true, formatter: (v: string) => formatMonth(v) } },
                      yAxis: { type: 'value', ...axisCommon(c), axisLabel: { color: c.text2, formatter: (v: number) => formatInr(v) } },
                      series: [
                        { name: 'Plan', type: 'bar', data: months.map((m) => m.plan), itemStyle: { color: c.series[0] } },
                        { name: 'PO', type: 'bar', data: months.map((m) => m.po), itemStyle: { color: c.series[1] } },
                        { name: 'GR', type: 'bar', data: months.map((m) => m.gr), itemStyle: { color: c.series[2] } },
                        { name: 'Variance', type: 'line', data: months.map((m) => m.variance), showSymbol: false, lineStyle: { color: c.danger, width: 2 }, itemStyle: { color: c.danger } },
                      ],
                    })} />
                  </Panel>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="By material group"><DataTable data={planByGroup(rows)} columns={gc} caption="Plan versus actual by material group" initialSort={[{ id: 'plan', desc: true }]} /></Panel>
                    <Panel title="By plant"><DataTable data={planByPlant(rows)} columns={pc} caption="Plan versus actual by plant" /></Panel>
                  </div>
                </>
              )}
            </>
          )
        }}
      </Gate>
    </>
  )
}
