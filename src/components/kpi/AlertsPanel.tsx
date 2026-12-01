import { AlertOctagon } from 'lucide-react'
import { formatDate, formatInr, formatInrFull, formatQty, titleCase } from '../../data/format'
import type { MaterialRow, ReorderRow } from '../../data/types'
import { Badge } from '../ui/Controls'
import { Panel } from '../ui/Panel'

export function AlertsPanel({ alerts, shortages }: { alerts: ReorderRow[]; shortages: MaterialRow[] }) {
  return (
    <Panel title="Top alerts" subtitle="HIGH-priority reorders, VITAL spares first, then by value (reorder.json); critical shortages (materials.json).">
      {alerts.length === 0 && shortages.length === 0 ? (
        <p className="text-sm text-t2">No high-priority reorders or critical shortages for this selection.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {alerts.map((a) => (
            <li key={a.recommendationId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-t1"><span className="num">{a.materialId}</span> · {titleCase(a.materialGroup)}</p>
                <p className="text-xs text-t3">Order {formatQty(a.recommendedQty, a.uom)} by {formatDate(a.recommendedPrDate)}{a.shutdownId ? ` · shutdown ${a.shutdownId}` : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={a.criticality === 'VITAL' ? 'bad' : 'warn'}>{titleCase(a.criticality)}</Badge>
                <span className="num text-sm text-t1" title={formatInrFull(a.estimatedValueInr)}>{formatInr(a.estimatedValueInr)}</span>
              </div>
            </li>
          ))}
          {shortages.map((m) => (
            <li key={m.materialId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <p className="flex items-center gap-2 text-sm text-t1"><AlertOctagon size={16} className="text-danger" aria-hidden /><span className="num">{m.materialId}</span> critical shortage</p>
              <span className="num text-xs text-t3">{formatQty(m.availableQty, m.uom)} available</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
