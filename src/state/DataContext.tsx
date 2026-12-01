import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { clearDatasetCache, loadDataset, schemaMismatch } from '../data/loader'
import type { Dims, Kpis, Manifest } from '../data/types'

export interface CoreData { manifest: Manifest; dims: Dims; kpis: Kpis }
type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: CoreData }

const Ctx = createContext<CoreData | null>(null)
export const useCore = (): CoreData => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useCore used outside DataProvider')
  return v
}

/** Core data (manifest, dims, kpis) is loaded at start; larger files load per screen. */
export function DataProvider({ children, loading, failed }: { children: ReactNode; loading: ReactNode; failed: (message: string, retry: () => void) => ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setState({ status: 'loading' })
    Promise.all([loadDataset('manifest'), loadDataset('dims'), loadDataset('kpis')])
      .then(([manifest, dims, kpis]) => {
        if (!live) return
        const mismatch = schemaMismatch(manifest)
        setState(mismatch ? { status: 'error', message: mismatch } : { status: 'ready', data: { manifest, dims, kpis } })
      })
      .catch((e: Error) => live && setState({ status: 'error', message: e.message }))
    return () => { live = false }
  }, [attempt])

  if (state.status === 'loading') return <>{loading}</>
  if (state.status === 'error') return <>{failed(state.message, () => { clearDatasetCache(); setAttempt((n) => n + 1) })}</>
  return <Ctx.Provider value={state.data}>{children}</Ctx.Provider>
}
