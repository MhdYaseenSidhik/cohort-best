import { useState } from 'react'
import { ReorderTable } from '../components/replenishment/ReorderTable'
import { Select } from '../components/ui/Controls'
import { EmptyBlock, Gate } from '../components/ui/States'
import { PageHeader, Stat } from '../components/ui/Panel'
import { formatInr, formatInrFull, formatQty, titleCase } from '../data/format'
import { matchesFilters, reorderTotals, sortReorder } from '../data/inventory'
import { useDataset } from '../state/useDataset'
import { useFilters } from '../state/useFilters'

export default function ReplenishmentPage() {
  const reorder = useDataset('reorder')
  const [f, , reset] = useFilters()
  const [priority, setPriority] = useState('ALL')
  const [shutdownOnly, setShutdownOnly] = useState(false)
  return (
    <>
      <PageHeader title="Replenishment" description="Reorder recommendations by priority with the recommended purchase-requisition date, quantity, value and reason." />
      <Gate state={reorder} label="reorder recommendations">
        {(r) => {
          const rows = sortReorder(r.rows.filter((x) => matchesFilters(x, f) && (priority === 'ALL' || x.priority === priority) && (!shutdownOnly || x.shutdownId)))
          const t = reorderTotals(rows)
          return (
            <>
              <div className="card grid grid-cols-2 items-end gap-3 p-3 md:grid-cols-4">
                <Select label="Priority" value={priority} onChange={setPriority} options={[{ value: 'ALL', label: 'All priorities' }, ...['HIGH', 'MEDIUM', 'LOW'].map((p) => ({ value: p, label: titleCase(p) }))]} />
                <label className="flex h-c-lg items-center gap-2 text-sm text-t1 md:h-c-md">
                  <input type="checkbox" checked={shutdownOnly} onChange={(e) => setShutdownOnly(e.target.checked)} className="size-4 accent-[var(--accent)]" />
                  Shutdown-linked only
                </label>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <Stat label="Recommendations" value={t.count} hint="reorder.json" />
                <Stat label="Quantity" value={<span className="text-lg">{Object.entries(t.qtyByUom).map(([u, v]) => formatQty(v, u)).join(' · ') || '—'}</span>} hint="per unit, never added across units" />
                <Stat label="Estimated value" value={formatInr(t.valueInr)} title={formatInrFull(t.valueInr)} hint="INR, secondary measure" />
              </div>
              {rows.length === 0 ? <EmptyBlock title="No recommendations match" hint="Change the priority or shutdown filter, or reset the global filters." onReset={() => { setPriority('ALL'); setShutdownOnly(false); reset() }} /> : <ReorderTable rows={rows} uomTotals={t.qtyByUom} valueTotal={t.valueInr} />}
            </>
          )
        }}
      </Gate>
    </>
  )
}
