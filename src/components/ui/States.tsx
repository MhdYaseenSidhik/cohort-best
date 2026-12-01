import { AlertTriangle, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Async } from '../../state/useDataset'
import { Button } from './Controls'

export function SkeletonBlock({ height = 'h-40', label = 'Loading' }: { height?: string; label?: string }) {
  return <div role="status" aria-label={label} className={`skeleton w-full ${height}`} />
}

export function ScreenSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-24" />)}
      </div>
      <div className="skeleton h-64" />
      <div className="skeleton h-40" />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function ErrorBlock({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-3 border-danger p-6">
      <div className="flex items-center gap-2 text-danger"><AlertTriangle size={20} aria-hidden /><h2 className="text-lg font-semibold">{title}</h2></div>
      <p className="max-w-prose text-sm text-t2">{message}</p>
      {onRetry && <Button onClick={onRetry} variant="primary">Retry</Button>}
    </div>
  )
}

export function EmptyBlock({ title, hint, onReset }: { title: string; hint: string; onReset?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-8 text-center">
      <Inbox size={24} className="text-t3" aria-hidden />
      <h3 className="text-base font-semibold text-t1">{title}</h3>
      <p className="max-w-prose text-sm text-t2">{hint}</p>
      {onReset && <Button onClick={onReset}>Reset filters</Button>}
    </div>
  )
}

/** Renders loading, error or content for an async dataset. */
export function Gate<T>({ state, label, children }: { state: Async<T> & { retry: () => void }; label: string; children: (data: T) => ReactNode }) {
  if (state.status === 'loading') return <ScreenSkeleton label={`Loading ${label}`} />
  if (state.status === 'error') return <ErrorBlock title={`Could not load ${label}`} message={state.message} onRetry={state.retry} />
  return <>{children(state.data)}</>
}
