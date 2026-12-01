import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixtures } from './fixtures'

vi.mock('echarts-for-react', () => ({ default: () => <div data-testid="echart" /> }))
vi.mock('../data/loader', async (orig) => {
  const real = await orig<typeof import('../data/loader')>()
  return { ...real, loadDataset: vi.fn((name: keyof typeof fixtures) => Promise.resolve(fixtures[name])), clearDatasetCache: vi.fn() }
})

import App from '../App'
import { loadDataset } from '../data/loader'

const go = (view: string, query = '') => {
  window.history.replaceState(null, '', `/${query}#/${view}`)
}

beforeEach(() => { go('overview') })
afterEach(() => cleanup())

describe('screens render with fixture data', () => {
  it('Overview: KPI tiles, definition, unit, as-of, alerts and the disclaimer', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Overview' }, { timeout: 8000 })).toBeInTheDocument()
    expect(await screen.findByText('Top alerts')).toBeInTheDocument()
    expect(screen.getByText('Gross inventory value')).toBeInTheDocument()
    expect(screen.getByText('Total stock value.')).toBeInTheDocument()
    expect(screen.getAllByText(/Simulated POC figure/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Not in data/).length).toBeGreaterThanOrEqual(3)
    expect(screen.getByText('M1', { exact: false })).toBeInTheDocument()
  })

  it('Overview: says plainly that KPIs are not filtered by type/group/criticality', async () => {
    go('overview', '?crit=VITAL')
    render(<App />)
    expect(await screen.findByText(/KPIs are not filtered/)).toBeInTheDocument()
  })

  it('Overview: a filter that matches nothing shows the empty state', async () => {
    go('overview', '?group=NOPE')
    render(<App />)
    expect(await screen.findByText('No materials match these filters')).toBeInTheDocument()
  })

  it('KPI scorecard: lists every catalog KPI', async () => {
    go('scorecard')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'KPI scorecard' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('Days on hand').length).toBeGreaterThan(0))
    expect(screen.getAllByText('Inventory turnover').length).toBeGreaterThan(0)
  })

  it('Inventory health: breakdowns and the group drill-down', async () => {
    go('health')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'By inventory status' }, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getByText('Drill-down')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('cell', { name: 'Filters' }))
    expect(await screen.findByText('M1')).toBeInTheDocument()
  })

  it('Replenishment: table with totals per unit', async () => {
    go('replenishment')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Replenishment' })).toBeInTheDocument()
    expect(await screen.findByText(/1 recommendations/)).toBeInTheDocument()
    expect(screen.getAllByText('₹1.25 Cr').length).toBeGreaterThan(0)
  })

  it('Daily consumption: totals, chart and shutdown note', async () => {
    go('consumption')
    render(<App />)
    expect(await screen.findByText(/Total in range \(EA\)/)).toBeInTheDocument()
    expect(screen.getByText('Planned shutdown days shaded')).toBeInTheDocument()
    expect(screen.getAllByTestId('echart').length).toBeGreaterThan(0)
  })

  it('Demand forecast: horizon selector changes the totals; backtest is labelled', async () => {
    go('forecast')
    render(<App />)
    expect(await screen.findByText(/12 months · 365 days · EA/, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getAllByText('3,650 EA').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('radio', { name: '3 months' }))
    await waitFor(() => expect(screen.getAllByText('900 EA').length).toBeGreaterThan(0))
    expect(screen.getByText(/The model was not given these dates/)).toBeInTheDocument()
    expect(screen.getByText(/Planned shutdown days: 1 in this horizon/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Backtest' }))
    expect(await screen.findByText(/BACKTEST, not a forecast/)).toBeInTheDocument()
    expect(screen.getByText('Model and backtest errors')).toBeInTheDocument()
  })

  it('Demand forecast: with available false shows the reason and the backtest only', async () => {
    const orig = fixtures.forecast
    ;(fixtures as { forecast: unknown }).forecast = { available: false, reason: 'No model trained.', kind: 'forecast', granularity: 'day', horizons: [], plannedShutdownDays: [], totals: [], byPlantDay: [], byPlantMonth: [], rows: [] }
    go('forecast')
    render(<App />)
    expect(await screen.findByText('No model trained.', { exact: false })).toBeInTheDocument()
    expect(await screen.findByText(/BACKTEST, not a forecast/)).toBeInTheDocument()
    ;(fixtures as { forecast: unknown }).forecast = orig
  })

  it('Plan versus actual: value-based labelling and group table', async () => {
    go('plan')
    render(<App />)
    expect(await screen.findByText('Value-based.')).toBeInTheDocument()
    expect(await screen.findByText('By material group')).toBeInTheDocument()
  })
})

describe('error and schema states', () => {
  it('shows an error naming a schema mismatch', async () => {
    const m = { ...fixtures.manifest, schemaVersion: 3 }
    vi.mocked(loadDataset).mockImplementation(((name: keyof typeof fixtures) => Promise.resolve(name === 'manifest' ? m : fixtures[name])) as never)
    render(<App />)
    expect(await screen.findByText(/schemaVersion 3/)).toBeInTheDocument()
    vi.mocked(loadDataset).mockImplementation(((name: keyof typeof fixtures) => Promise.resolve(fixtures[name])) as never)
  })

  it('shows a recoverable error when a file fails to load', async () => {
    vi.mocked(loadDataset).mockImplementation(((name: keyof typeof fixtures) => (name === 'reorder' ? Promise.reject(new Error('reorder.json could not be loaded (HTTP 404).')) : Promise.resolve(fixtures[name]))) as never)
    go('replenishment')
    render(<App />)
    expect(await screen.findByText(/reorder.json could not be loaded/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    vi.mocked(loadDataset).mockImplementation(((name: keyof typeof fixtures) => Promise.resolve(fixtures[name])) as never)
  })
})
