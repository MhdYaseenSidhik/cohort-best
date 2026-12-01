import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

interface Opt { value: string; label: string }

export function Select({ label, value, options, onChange, id }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void; id?: string }) {
  const sid = id ?? `sel-${label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <label htmlFor={sid} className="flex min-w-0 flex-col gap-1 text-xs font-medium text-t2">
      {label}
      <select
        id={sid}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-c-lg w-full min-w-0 appearance-none rounded-sm border border-line-strong bg-s1 bg-no-repeat px-3 pr-8 text-sm font-normal text-t1 transition-colors hover:border-accent md:h-c-md"
        style={{ backgroundImage: 'linear-gradient(45deg, transparent 50%, var(--text-3) 50%), linear-gradient(135deg, var(--text-3) 50%, transparent 50%)', backgroundPosition: 'calc(100% - 16px) 55%, calc(100% - 11px) 55%', backgroundSize: '5px 5px, 5px 5px' }}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

export function MonthInput({ label, value, onChange, min, max }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  const id = `month-${label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1 text-xs font-medium text-t2">
      {label}
      <input
        id={id}
        type="month"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-c-lg w-full min-w-0 rounded-sm border border-line-strong bg-s1 px-3 text-sm font-normal text-t1 transition-colors hover:border-accent md:h-c-md"
      />
    </label>
  )
}

/** Segmented control (radio group semantics) for horizon, unit and view switches. */
export function Segmented({ label, value, options, onChange }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line-strong bg-s2 p-1">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`h-c-lg min-w-c-lg rounded-sm px-4 text-sm font-medium transition-colors md:h-c-sm md:px-3 ${on ? 'bg-accent text-accent-contrast shadow-e1' : 'text-t2 hover:bg-s3 hover:text-t1'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Button({ children, onClick, variant = 'secondary', disabled, ariaLabel, title }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; ariaLabel?: string; title?: string }) {
  const styles = {
    primary: 'bg-accent text-accent-contrast hover:bg-accent-hover',
    secondary: 'border border-line-strong bg-s1 text-t1 hover:bg-s2',
    ghost: 'text-t2 hover:bg-s2 hover:text-t1',
  }[variant]
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      className={`inline-flex h-c-lg items-center justify-center gap-2 rounded-sm px-4 text-sm font-medium transition-colors active:translate-y-px disabled:opacity-50 md:h-c-md ${styles}`}
    >
      {children}
    </button>
  )
}

export function Badge({ tone = 'neutral', children, title }: { tone?: 'neutral' | 'good' | 'bad' | 'warn' | 'info' | 'accent'; children: ReactNode; title?: string }) {
  const t = {
    neutral: 'bg-s3 text-t2',
    good: 'bg-success-soft text-success',
    bad: 'bg-danger-soft text-danger',
    warn: 'bg-warning-soft text-warning',
    info: 'bg-info-soft text-info',
    accent: 'bg-accent-soft text-accent',
  }[tone]
  return <span title={title} className={`inline-flex items-center rounded-sm px-2 py-1 text-xs font-semibold ${t}`}>{children}</span>
}

/** Styled checkbox: the native input stays in the tab order (visually hidden) and drives a token-styled box with a visible focus ring. */
export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="group inline-flex h-c-lg min-w-c-lg cursor-pointer items-center gap-2 text-sm text-t1 md:h-c-md">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-s1 text-accent-contrast transition-colors group-hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus-ring)]"
      >
        {checked && <Check size={14} strokeWidth={3} />}
      </span>
      {label}
    </label>
  )
}
