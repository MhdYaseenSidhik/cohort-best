import { useMemo } from 'react'
import { formatDate } from '../data/format'
import { latestKpiMonth } from '../data/kpi'
import { KpiNotice } from '../components/kpi/KpiNotice'
import { KpiTrendChart } from '../components/kpi/KpiTrendChart'
import { buildScoreRows, ScorecardTable } from '../components/kpi/ScorecardTable'
import { Segmented } from '../components/ui/Controls'
import { Notice, PageHeader } from '../components/ui/Panel'
import { useCore } from '../state/DataContext'
import { useParam } from '../state/url'
import { useFilters } from '../state/useFilters'

export default function ScorecardPage() {
  const { kpis, manifest } = useCore()
  const [f, set] = useFilters()
  const [sel, setSel] = useParam('kpi', 'GROSS_INVENTORY_VALUE_INR')
  const month = latestKpiMonth(manifest.asOf)
  const rows = useMemo(() => buildScoreRows(kpis, f.plant, month, f.from, f.to), [kpis, f.plant, month, f.from, f.to])
  const entry = kpis.catalog.find((c) => c.code === sel) ?? kpis.catalog[0]
  return (
    <>
      <PageHeader
        title="KPI scorecard"
        description={`Every KPI in the catalog: latest value (${month}), change against the prior month and the same month last year. Green and red follow each KPI's direction; neutral KPIs stay grey.`}
        actions={<Segmented label="Scope" value={f.plant === 'ALL' ? 'ALL' : 'PLANT'} options={[{ value: 'ALL', label: 'All plants' }, { value: 'PLANT', label: 'Plant 1' }]} onChange={(v) => set({ plant: v === 'ALL' ? 'ALL' : 'HZL_DEMO_01' })} />}
      />
      <KpiNotice f={f} />
      {f.plant === 'ALL' && <Notice tone="warn" title="Check before comparing.">The All plants rows come straight from the source portfolio values (they cover 100 stock lines, the plant has 50), so they do not reconcile with the plant-only screens.</Notice>}
      <ScorecardTable rows={rows} month={month} onSelect={setSel} />
      <p className="text-xs text-t3">Select a row to chart it. As of {formatDate(manifest.asOf)}.</p>
      <KpiTrendChart kpis={kpis} entry={entry} plant={f.plant} from={f.from} to={f.to} />
    </>
  )
}
