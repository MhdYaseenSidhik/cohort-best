import { Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSearch } from '../../state/url'
import { useTheme } from '../../state/theme'
import { Button } from '../ui/Controls'
import { DisclaimerStrip, Footer } from './Footer'
import { SideNav } from './SideNav'
import { FilterBar } from './FilterBar'

export function Shell({ view, children }: { view: string; children: ReactNode }) {
  const [theme, toggle] = useTheme()
  const search = useSearch()
  return (
    <div className="min-h-screen bg-app text-t1">
      <a
        href="#main"
        onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView() }}
        className="sr-only z-30 inline-flex min-h-c-lg min-w-c-lg items-center justify-center rounded-sm bg-accent px-4 text-sm font-medium text-accent-contrast focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-s1">
        <div className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-t1">AI Inventory Control</p>
            <p className="truncate text-xs text-t3">Stores &amp; spares · Plant HZL_DEMO_01 · ZSPR / ZSPN</p>
          </div>
          <Button onClick={toggle} variant="secondary" ariaLabel={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Toggle theme">
            {theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </Button>
        </div>
      </header>
      <DisclaimerStrip />
      <div className="mx-auto grid max-w-page gap-4 px-4 py-4 md:grid-cols-[var(--nav-width)_minmax(0,1fr)] md:gap-6 md:py-6">
        <aside className="min-w-0 md:sticky md:top-20 md:self-start"><SideNav view={view} search={search} /></aside>
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-col gap-4 outline-none">
          <FilterBar />
          {children}
          <Footer />
        </main>
      </div>
    </div>
  )
}
