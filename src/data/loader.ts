import { SUPPORTED_SCHEMA_VERSION } from './types'
import type { DatasetMap, DatasetName, Manifest } from './types'

const cache = new Map<string, Promise<unknown>>()

/** Single point of data access: fetches <BASE_URL>data/<name>.json. Swap this to move the source. */
export function datasetUrl(name: DatasetName): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : base + '/'}data/${name}.json`
}

export function loadDataset<N extends DatasetName>(name: N): Promise<DatasetMap[N]> {
  const hit = cache.get(name)
  if (hit) return hit as Promise<DatasetMap[N]>
  const p = fetch(datasetUrl(name)).then(async (res) => {
    if (!res.ok) throw new Error(`${name}.json could not be loaded (HTTP ${res.status}).`)
    return (await res.json()) as DatasetMap[N]
  })
  p.catch(() => cache.delete(name))
  cache.set(name, p)
  return p
}

export function clearDatasetCache(): void {
  cache.clear()
}

export function schemaMismatch(m: Manifest): string | null {
  return m.schemaVersion === SUPPORTED_SCHEMA_VERSION
    ? null
    : `manifest.json declares schemaVersion ${m.schemaVersion} but this dashboard implements SCHEMA.md version ${SUPPORTED_SCHEMA_VERSION}.`
}
