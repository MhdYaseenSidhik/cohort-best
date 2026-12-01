import { kpiFilteredByUnsupported } from '../../data/filters'
import type { Filters } from '../../data/filters'
import { Notice } from '../ui/Panel'

/** Said plainly whenever a filter kpis.json cannot honour is set. */
export function KpiNotice({ f }: { f: Filters }) {
  return (
    <>
      {f.plant === 'ALL' && <Notice tone="info">All plants shows the portfolio values published by the source (ALL_PLANTS); they are not a sum of plants.</Notice>}
      {kpiFilteredByUnsupported(f) && <Notice tone="warn" title="KPIs are not filtered.">KPI values are published per plant only. The material type, group and criticality filters do not apply to them; they keep the plant values.</Notice>}
    </>
  )
}
