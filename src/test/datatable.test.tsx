import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTable } from '../components/ui/DataTable'

afterEach(() => cleanup())

interface Row { name: string; qty: number }
const data: Row[] = [{ name: 'Alpha', qty: 2 }, { name: 'Beta', qty: 5 }]
const columns = [
  { id: 'name', header: 'Name', accessorFn: (r: Row) => r.name },
  { id: 'qty', header: 'Qty', accessorFn: (r: Row) => r.qty, meta: { numeric: true } },
]

describe('DataTable drill-down rows', () => {
  it('exposes each clickable row as a named native button (Enter and Space come from the browser)', () => {
    render(<DataTable data={data} columns={columns} caption="t" onRowClick={() => {}} rowLabel={(r) => `Open ${r.name}`} />)
    const alpha = screen.getByRole('button', { name: 'Open Alpha' })
    expect(alpha.tagName).toBe('BUTTON')
    expect(alpha.getAttribute('type')).toBe('button')
    expect(screen.getByRole('button', { name: 'Open Beta' })).toBeInTheDocument()
    expect(document.querySelector('tbody tr[tabindex]')).toBeNull()
  })

  it('click on the row button drills down with that row', () => {
    const onRow = vi.fn()
    render(<DataTable data={data} columns={columns} caption="t" onRowClick={onRow} rowLabel={(r) => `Open ${r.name}`} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open Beta' }))
    expect(onRow).toHaveBeenCalledTimes(1)
    expect(onRow).toHaveBeenCalledWith(data[1])
  })

  it('has no row buttons without onRowClick', () => {
    render(<DataTable data={data} columns={columns} caption="t" />)
    expect(screen.queryByRole('button', { name: /Open/ })).toBeNull()
  })
})
