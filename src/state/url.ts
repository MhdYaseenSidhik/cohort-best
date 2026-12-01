import { useCallback, useSyncExternalStore } from 'react'

const EVENT = 'urlchange'

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(EVENT, cb)
  }
}
const getSearch = () => window.location.search

/** The query string is the single source of truth for filters and view state, so a view can be shared. */
export function useSearch(): string {
  return useSyncExternalStore(subscribe, getSearch, () => '')
}

export function useSetParams(): (patch: Record<string, string | null>, opts?: { push?: boolean }) => void {
  return useCallback((patch, opts) => {
    const p = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '') p.delete(k)
      else p.set(k, v)
    }
    const s = p.toString()
    const url = `${window.location.pathname}${s ? `?${s}` : ''}${window.location.hash}`
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      if (opts?.push) window.history.pushState(null, '', url)
      else window.history.replaceState(null, '', url)
      window.dispatchEvent(new Event(EVENT))
    }
  }, [])
}

export function useParam(key: string, fallback = ''): [string, (v: string | null, opts?: { push?: boolean }) => void] {
  const search = useSearch()
  const set = useSetParams()
  const v = new URLSearchParams(search).get(key) ?? fallback
  return [v, (val, opts) => set({ [key]: val }, opts)]
}
