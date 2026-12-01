import { BreakdownPanel } from '../components/health/BreakdownPanel'
import { Breadcrumb, DrillPanel, GroupTable, MaterialTable } from '../components/health/DrillDown'
import { MaterialDetail } from '../components/health/MaterialDetail'
import { Segmented } from '../components/ui/Controls'
import { EmptyBlock, Gate } from '../components/ui/States'
import { Notice, PageHeader } from '../components/ui/Panel'
import { breakdown, filterMaterials, filterSummary, unitsPresent } from '../data/inventory'
import { formatDate } from '../data/format'
import { useCore } from '../state/DataContext'
import { useParam } from '../state/url'
import { useDataset } from '../state/useDataset'
import { useFilters } from '../state/useFilters'

export default function HealthPage() {
  const { manifest, dims } = useCore()
  const [f, set, reset] = useFilters()
  const summary = useDataset('inventory_summary')
  const materials = useDataset('materials')
  const [uomParam, setUom] = useParam('uom', 'EA')
  const [level, setLevel] = useParam('drill', '')
  const [matId, setMat] = useParam('material', '')
  const group = f.group !== 'ALL' && level ? f.group : f.group !== 'ALL' ? f.group : null

  return (
    <>
      <PageHeader title="Inventory health and drill-down" description={`Value and counts by classification, then plant to material group to material. As of ${formatDate(manifest.asOf)}.`} />
      <Gate state={summary} label="inventory summary">
        {(s) => (
          <Gate state={materials} label="materials">
            {(m) => {
              const rows = filterSummary(s.rows, f)
              const mats = filterMaterials(m.rows, f)
              if (!rows.length || !mats.length) return <EmptyBlock title="No inventory matches these filters" hint="inventory_summary.json has no rows for this combination. Reset to see all materials." onReset={reset} />
              const units = unitsPresent(rows)
              const uom = units.includes(uomParam) ? uomParam : units[0]
              const material = matId ? mats.find((x) => x.materialId === matId) : undefined
              const groupMats = group ? mats.filter((x) => x.materialGroup === group) : []
              return (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm text-t2">Quantity unit</span>
                    <Segmented label="Quantity unit" value={uom} options={units.map((u) => ({ value: u, label: u }))} onChange={(v) => setUom(v)} />
                    <span className="text-xs text-t3">Quantities are shown for one unit at a time; INR values cover every unit.</span>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <BreakdownPanel title="By inventory status" rows={breakdown(rows, 'inventoryStatus')} uom={uom} />
                    <BreakdownPanel title="By criticality" rows={breakdown(rows, 'criticality')} uom={uom} />
                    <BreakdownPanel title="By ABC class" rows={breakdown(rows, 'abcClass')} uom={uom} />
                    <BreakdownPanel title="By movement class" rows={breakdown(rows, 'movementClass')} uom={uom} />
                    <BreakdownPanel title="By material type" rows={breakdown(rows, 'materialType')} uom={uom} />
                  </div>
                  <DrillPanel title="Drill-down">
                    <Breadcrumb
                      plant={dims.plants[0]?.plantId ?? 'Plant'}
                      group={group}
                      material={material ? material.materialId : null}
                      onNav={(lv) => { setMat(null); if (lv === 'plant') { set({ group: 'ALL' }); setLevel(null) } }}
                    />
                    {material ? <MaterialDetail m={material} />
                      : group ? (
                        <>
                          <Notice>Materials in {group.replace(/_/g, ' ').toLowerCase()}. Select a material for its detail.</Notice>
                          <MaterialTable rows={groupMats} onPick={(id) => setMat(id, { push: true })} />
                        </>
                      ) : (
                        <>
                          <Notice>Select a material group to list its materials.</Notice>
                          <GroupTable rows={mats} onPick={(g) => { set({ group: g }); setLevel('materials') }} />
                        </>
                      )}
                  </DrillPanel>
                </>
              )
            }}
          </Gate>
        )}
      </Gate>
    </>
  )
}
