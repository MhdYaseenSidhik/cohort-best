import type { ReactNode } from 'react'

export function Panel({ title, subtitle, actions, children, className = '' }: { title?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card flex min-w-0 flex-col gap-3 p-4 ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-t1">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs text-t3">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-t1">{title}</h1>
        <p className="mt-1 max-w-prose text-sm text-t2">{description}</p>
      </div>
      {actions}
    </div>
  )
}

export function Notice({ tone = 'info', children, title }: { tone?: 'info' | 'warn' | 'backtest'; children: ReactNode; title?: string }) {
  const t = {
    info: 'border-info bg-info-soft text-t1',
    warn: 'border-shutdown bg-shutdown-soft text-t1',
    backtest: 'border-accent bg-accent-soft text-t1',
  }[tone]
  return (
    <div role="note" className={`rounded-md border-l-4 px-4 py-3 text-sm ${t}`}>
      {title && <strong className="mr-2 font-semibold">{title}</strong>}
      {children}
    </div>
  )
}

export function Stat({ label, value, hint, title }: { label: string; value: ReactNode; hint?: ReactNode; title?: string }) {
  return (
    <div className="card flex min-w-0 flex-col gap-1 p-4" title={title}>
      <span className="text-xs font-medium text-t2">{label}</span>
      <span className="num text-xl font-semibold text-t1">{value}</span>
      {hint && <span className="text-xs text-t3">{hint}</span>}
    </div>
  )
}
