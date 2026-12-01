import { formatDate } from '../../data/format'
import { useCore } from '../../state/DataContext'

/** On every screen: simulated POC disclaimer and the as-of date. */
export function Footer() {
  const { manifest } = useCore()
  return (
    <footer className="mt-8 border-t border-line pt-4 text-xs text-t3">
      <p><strong className="font-semibold text-t2">{manifest.disclaimer}</strong></p>
      <p className="mt-1">Data as of {formatDate(manifest.asOf)} · published {formatDate(manifest.generatedAt.slice(0, 10))} · schema v{manifest.schemaVersion} · plant {manifest.plant ?? 'n/a'}</p>
    </footer>
  )
}

/** Compact disclaimer strip pinned under the header so it is visible without scrolling. */
export function DisclaimerStrip() {
  const { manifest } = useCore()
  return (
    <div role="note" className="border-b border-line bg-warning-soft px-4 py-2 text-xs text-t1">
      <span className="mx-auto block max-w-page"><strong className="font-semibold">Simulated POC.</strong> {manifest.disclaimer} <span className="whitespace-nowrap text-t2">As of {formatDate(manifest.asOf)}.</span></span>
    </div>
  )
}
