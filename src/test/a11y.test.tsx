import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useState } from 'react'
import { Checkbox } from '../components/ui/Controls'
import { KpiTile } from '../components/kpi/KpiTile'
import { fixtures } from './fixtures'

afterEach(() => cleanup())

function Harness() {
  const [on, setOn] = useState(false)
  return <Checkbox label="Shutdown-linked only" checked={on} onChange={setOn} />
}

describe('accessibility controls', () => {
  it('Checkbox is a labelled, toggleable checkbox', () => {
    render(<Harness />)
    const box = screen.getByRole('checkbox', { name: 'Shutdown-linked only' })
    expect(box).not.toBeChecked()
    fireEvent.click(box)
    expect(box).toBeChecked()
  })

  it('KPI definition icon is a button with a 40px control-size class', () => {
    const kpis = fixtures['kpis'] as never
    const code = (kpis as { catalog: { code: string }[] }).catalog[0].code
    render(<KpiTile kpis={kpis} code={code} plant="ALL_PLANTS" asOf="2025-12-31" />)
    const btn = screen.getByRole('button', { name: /^Definition:/ })
    expect(btn.className).toContain('size-c-lg')
  })
})
