import { countByStatus, filterMaterials, topAlerts } from '../data/inventory'
import { matchesFilters } from '../data/inventory'
import { formatDate } from '../data/format'
import { AlertsPanel } from '../components/kpi/AlertsPanel'
import { KpiNotice } from '../components/kpi/KpiNotice'
import { KpiTile, NotInData } from '../components/kpi/KpiTile'
import { EmptyBlock, Gate } from '../components/ui/States'
import { PageHeader, Stat } from '../components/ui/Panel'
import { useCore } from '../state/DataContext'
import { useDataset } from '../state/useDataset'
import { useFilters } from '../state/useFilters'
import { loadDataset } from '../data/loader'
import { useEffect, useState } from 'react'
import type { Reorder } from '../data/types'

const TILES = [
  'GROSS_INVENTORY_VALUE_INR', 'GROSS_INVENTORY_QTY', 'DAYS_ON_HAND', 'INVENTORY_TURNOVER',
  'NON_MOVING_VALUE_INR', 'SLOW_MOVING_VALUE_INR', 'OBSOLETE_VALUE_INR', 'CRITICAL_SPARE_AVAILABILITY_PCT', 'STOCKOUT_LINES',
]

export default function OverviewPage() {
  const { kpis, manifest } = useCore()
  const [f, , reset] = useFilters()
  const materials = useDataset('materials')
  const [reorder, setReorder] = useState<Reorder | null>(null)
  useEffect(() => { loadDataset('reorder').then(setReorder).catch(() => setReorder(null)) }, [])

  return (
    <>
      <PageHeader title="Overview" description={`Inventory monitoring for ${f.plant === 'ALL' ? 'all plants' : f.plant}, as of ${formatDate(manifest.asOf)}.`} />
      <KpiNotice f={f} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TILES.map((code) => <KpiTile key={code} kpis={kpis} code={code} plant={f.plant} asOf={manifest.asOf} />)}
        <NotInData label="Excess value" why="No excess-value KPI exists in kpis.json; see GAPS in docs/DASHBOARD_PLAN.md." />
        <NotInData label="Potential inventory reduction" why="No such KPI in kpis.json; not computed." />
        <NotInData label="Working-capital opportunity" why="No such KPI in kpis.json; not computed." />
      </div>
      <Gate state={materials} label="materials">
        {(m) => {
          const rows = filterMaterials(m.rows, f)
          if (!rows.length) return <EmptyBlock title="No materials match these filters" hint="Material counts and alerts come from materials.json. Widen the plant, type, group or criticality filter." onReset={reset} />
          const alerts = reorder ? topAlerts(reorder.rows.filter((r) => matchesFilters(r, f))) : []
          const shortages = rows.filter((r) => r.inventoryStatus === 'CRITICAL_SHORTAGE' && r.criticality === 'VITAL')
          return (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Stat label="Materials in view" value={rows.length} hint="materials.json" />
                <Stat label="Understock" value={countByStatus(rows, 'UNDERSTOCK')} hint="materials with status UNDERSTOCK" />
                <Stat label="Critical shortage" value={countByStatus(rows, 'CRITICAL_SHORTAGE')} hint="materials with status CRITICAL_SHORTAGE" />
              </div>
              <AlertsPanel alerts={alerts} shortages={shortages} />
            </>
          )
        }}
      </Gate>
    </>
  )
}
