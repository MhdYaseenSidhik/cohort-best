import { useMemo } from 'react'
import { parseFilters, writeFilters } from '../data/filters'
import type { Filters } from '../data/filters'
import { useSearch, useSetParams } from './url'

export function useFilters(): [Filters, (patch: Partial<Filters>) => void, () => void] {
  const search = useSearch()
  const setParams = useSetParams()
  const f = useMemo(() => parseFilters(search), [search])
  const set = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch }
    const q = new URLSearchParams(writeFilters(window.location.search, next))
    const out: Record<string, string | null> = {}
    for (const k of ['plant', 'type', 'group', 'crit', 'from', 'to']) out[k] = q.get(k)
    setParams(out)
  }
  const reset = () => setParams({ plant: null, type: null, group: null, crit: null, from: null, to: null })
  return [f, set, reset]
}
