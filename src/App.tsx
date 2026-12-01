import { lazy, Suspense, useEffect, useState } from 'react'
import { Shell } from './components/shell/Shell'
import { currentView } from './components/shell/nav'
import { ErrorBlock, ScreenSkeleton } from './components/ui/States'
import { DataProvider } from './state/DataContext'

const Overview = lazy(() => import('./pages/OverviewPage'))
const Scorecard = lazy(() => import('./pages/ScorecardPage'))
const Health = lazy(() => import('./pages/HealthPage'))
const Replenishment = lazy(() => import('./pages/ReplenishmentPage'))
const Consumption = lazy(() => import('./pages/ConsumptionPage'))
const Forecast = lazy(() => import('./pages/ForecastPage'))
const Plan = lazy(() => import('./pages/PlanPage'))

const PAGES: Record<string, React.LazyExoticComponent<() => JSX.Element>> = {
  overview: Overview, scorecard: Scorecard, health: Health, replenishment: Replenishment,
  consumption: Consumption, forecast: Forecast, plan: Plan,
}

function useHashView(): string {
  const [view, setView] = useState(() => currentView(window.location.hash))
  useEffect(() => {
    const on = () => setView(currentView(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return view
}

function Screens() {
  const view = useHashView()
  const Page = PAGES[view]
  return (
    <Shell view={view}>
      <Suspense fallback={<ScreenSkeleton label="Loading screen" />}><Page /></Suspense>
    </Shell>
  )
}

export default function App() {
  return (
    <DataProvider
      loading={<div className="mx-auto max-w-page p-6"><ScreenSkeleton label="Loading manifest, dimensions and KPIs" /></div>}
      failed={(message, retry) => <div className="mx-auto max-w-page p-6"><ErrorBlock title="The data could not be loaded" message={message} onRetry={retry} /></div>}
    >
      <Screens />
    </DataProvider>
  )
}
