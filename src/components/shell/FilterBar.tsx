import { FilterX } from 'lucide-react'
import { ALL, hasActiveFilters } from '../../data/filters'
import { titleCase } from '../../data/format'
import { useCore } from '../../state/DataContext'
import { useFilters } from '../../state/useFilters'
import { Button, MonthInput, Select } from '../ui/Controls'

/** Global filters live in the URL query string so a view can be shared. */
export function FilterBar() {
  const { dims } = useCore()
  const [f, set, reset] = useFilters()
  const opt = (all: string, items: { value: string; label: string }[]) => [{ value: ALL, label: all }, ...items]
  return (
    <form aria-label="Global filters" onSubmit={(e) => e.preventDefault()} className="card grid grid-cols-2 items-end gap-3 p-3 md:grid-cols-4 xl:grid-cols-[repeat(6,minmax(0,1fr))_auto]">
      <Select label="Plant" value={f.plant} onChange={(v) => set({ plant: v })} options={opt('All plants', dims.plants.map((p) => ({ value: p.plantId, label: p.name })))} />
      <Select label="Material type" value={f.type} onChange={(v) => set({ type: v })} options={opt('All types', dims.materialTypes.map((t) => ({ value: t.code, label: t.name })))} />
      <Select label="Material group" value={f.group} onChange={(v) => set({ group: v })} options={opt('All groups', dims.materialGroups.map((g) => ({ value: g.code, label: g.name })))} />
      <Select label="Criticality" value={f.crit} onChange={(v) => set({ crit: v })} options={opt('All criticalities', dims.criticality.map((c) => ({ value: c.code, label: titleCase(c.code) })))} />
      <MonthInput label="From month" value={f.from} onChange={(v) => set({ from: v })} min="2022-01" max="2026-12" />
      <MonthInput label="To month" value={f.to} onChange={(v) => set({ to: v })} min="2022-01" max="2026-12" />
      <div className="col-span-2 md:col-span-4 xl:col-span-1">
        <Button onClick={reset} variant="ghost" disabled={!hasActiveFilters(f)} ariaLabel="Reset all filters"><FilterX size={16} aria-hidden />Reset</Button>
      </div>
    </form>
  )
}
