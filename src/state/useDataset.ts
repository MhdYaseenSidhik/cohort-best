import { useCallback, useEffect, useState } from 'react'
import { clearDatasetCache, loadDataset } from '../data/loader'
import type { DatasetMap, DatasetName } from '../data/types'

export type Async<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T }

/** Loads one dataset when the screen that needs it opens. */
export function useDataset<N extends DatasetName>(name: N): Async<DatasetMap[N]> & { retry: () => void } {
  const [state, setState] = useState<Async<DatasetMap[N]>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    setState({ status: 'loading' })
    loadDataset(name)
      .then((data) => live && setState({ status: 'ready', data }))
      .catch((e: Error) => live && setState({ status: 'error', message: e.message }))
    return () => { live = false }
  }, [name, attempt])
  const retry = useCallback(() => { clearDatasetCache(); setAttempt((n) => n + 1) }, [])
  return { ...state, retry }
}
