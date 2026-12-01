export const ALL = 'ALL'

export interface Filters {
  plant: string // 'ALL' or a plantId
  type: string // 'ALL' or material type code
  group: string // 'ALL' or material group code
  crit: string // 'ALL' or criticality code
  from: string // YYYY-MM or ''
  to: string // YYYY-MM or ''
}

export const DEFAULT_FILTERS: Filters = { plant: ALL, type: ALL, group: ALL, crit: ALL, from: '', to: '' }

const KEYS: (keyof Filters)[] = ['plant', 'type', 'group', 'crit', 'from', 'to']

export function parseFilters(search: string): Filters {
  const p = new URLSearchParams(search)
  const f = { ...DEFAULT_FILTERS }
  for (const k of KEYS) {
    const v = p.get(k)
    if (v) f[k] = v
  }
  return f
}

/** Writes the non-default filters into a copy of the query string, leaving other params alone. */
export function writeFilters(search: string, f: Filters): string {
  const p = new URLSearchParams(search)
  for (const k of KEYS) {
    if (f[k] && f[k] !== DEFAULT_FILTERS[k]) p.set(k, f[k])
    else p.delete(k)
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** True when a filter that kpis.json cannot honour (it is per plant only) is set. */
export function kpiFilteredByUnsupported(f: Filters): boolean {
  return f.type !== ALL || f.group !== ALL || f.crit !== ALL
}

export function inMonthRange(month: string, f: Pick<Filters, 'from' | 'to'>): boolean {
  if (f.from && month < f.from) return false
  if (f.to && month > f.to) return false
  return true
}

export function plantMatches(plantId: string, f: Pick<Filters, 'plant'>): boolean {
  return f.plant === ALL || f.plant === plantId
}

export function hasActiveFilters(f: Filters): boolean {
  return KEYS.some((k) => f[k] !== DEFAULT_FILTERS[k])
}
