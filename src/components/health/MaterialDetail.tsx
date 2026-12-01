import { useEffect, useState } from 'react'
import { formatDate, formatInr, formatInrFull, formatNum, formatQty, titleCase } from '../../data/format'
import { backtestForMaterial, forecastForMaterial, shutdownDateSet } from '../../data/forecast'
import { loadDataset } from '../../data/loader'
import type { Forecast, ForecastHoldout, MaterialRow, Reorder } from '../../data/types'
import { BacktestChart } from '../forecast/BacktestChart'
import { ForecastChart } from '../forecast/ForecastChart'
import { Badge } from '../ui/Controls'
import { Notice, Panel } from '../ui/Panel'
import { SkeletonBlock } from '../ui/States'
import { statusTone } from './DrillDown'

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4 border-b border-line py-2 text-sm"><dt className="text-t2">{k}</dt><dd className="num text-right font-medium text-t1">{v}</dd></div>
}

/** Material detail: stock, classification, reorder recommendation, backtest series and 12-month forecast when present. */
export function MaterialDetail({ m }: { m: MaterialRow }) {
  const [reorder, setReorder] = useState<Reorder | null>(null)
  const [fc, setFc] = useState<Forecast | null>(null)
  const [bt, setBt] = useState<ForecastHoldout | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    Promise.all([loadDataset('reorder'), loadDataset('forecast'), loadDataset('forecast_holdout')])
      .then(([r, f, h]) => { if (live) { setReorder(r); setFc(f); setBt(h) } })
      .catch((e: Error) => live && setErr(e.message))
    return () => { live = false }
  }, [m.materialId])

  const rec = reorder?.rows.find((r) => r.materialId === m.materialId)
  const fPts = fc?.available ? forecastForMaterial(fc.rows, m.materialId, 365) : []
  const bPts = bt ? backtestForMaterial(bt, m.materialId) : []
  const fTotal = fc?.totals.filter((t) => t.materialId === m.materialId) ?? []
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`${m.materialId} · ${m.description}`} subtitle={`${titleCase(m.materialGroup)} · ${m.materialType} · unit ${m.uom}`}>
          <div className="flex flex-wrap gap-2">
            <Badge tone={m.criticality === 'VITAL' ? 'bad' : 'warn'}>{titleCase(m.criticality)}</Badge>
            <Badge tone={statusTone(m.inventoryStatus)}>{titleCase(m.inventoryStatus)}</Badge>
            <Badge>ABC {m.abcClass}</Badge><Badge>XYZ {m.xyzClass}</Badge><Badge>{titleCase(m.movementClass)}</Badge>
          </div>
          <dl>
            <Row k="Available quantity" v={formatQty(m.availableQty, m.uom)} />
            <Row k="Value" v={<span title={formatInrFull(m.valueInr)}>{formatInr(m.valueInr)}</span>} />
            <Row k="Days on hand" v={formatNum(m.daysOnHand)} />
            <Row k="Days since last consumption" v={formatNum(m.daysSinceLastConsumption, 0)} />
            <Row k="Safety stock" v={formatQty(m.safetyStockQty, m.uom)} />
            <Row k="Reorder point" v={formatQty(m.reorderPointQty, m.uom)} />
            <Row k="Maximum stock" v={formatQty(m.maxStockQty, m.uom)} />
            <Row k="Trailing 12M demand" v={formatQty(m.trailing12mDemandQty, m.uom)} />
          </dl>
        </Panel>
        <Panel title="Reorder recommendation" subtitle="reorder.json">
          {!reorder && !err ? <SkeletonBlock height="h-32" /> : rec ? (
            <>
              <div className="flex flex-wrap gap-2"><Badge tone={rec.priority === 'HIGH' ? 'bad' : rec.priority === 'MEDIUM' ? 'warn' : 'neutral'}>{titleCase(rec.priority)} priority</Badge>{rec.shutdownId && <Badge tone="warn">Shutdown {rec.shutdownId}</Badge>}</div>
              <dl>
                <Row k="Recommended PR date" v={formatDate(rec.recommendedPrDate)} />
                <Row k="Recommended quantity" v={formatQty(rec.recommendedQty, rec.uom)} />
                <Row k="Estimated value" v={<span title={formatInrFull(rec.estimatedValueInr)}>{formatInr(rec.estimatedValueInr)}</span>} />
                <Row k="Open PR / PO" v={`${formatQty(rec.openPrQty, rec.uom)} / ${formatQty(rec.openPoQty, rec.uom)}`} />
              </dl>
              <p className="text-xs text-t2">{rec.reason}</p>
            </>
          ) : <p className="text-sm text-t2">No reorder recommendation for this material.</p>}
        </Panel>
      </div>
      {err && <Notice tone="warn" title="Forecast files could not be loaded.">{err}</Notice>}
      {fc?.available && fPts.length > 0 && (
        <Panel title="Forecast, 12 months, with band" subtitle={`${formatDate(fPts[0].date)} to ${formatDate(fPts[fPts.length - 1].date)} · 365 days · band is the 10–90% quantile range of this material`}>
          <ForecastChart actual={[]} forecast={fPts} shutdownDates={shutdownDateSet(fc.plannedShutdownDays)} uom={m.uom} label={`${m.materialId} 12-month forecast`} height={280} />
          <p className="num text-sm text-t2">Horizon totals: {[90, 180, 365].map((d) => `${d} d ${formatQty(fTotal.find((t) => t.days === d)?.predicted ?? 0, m.uom)}`).join(' · ')}</p>
        </Panel>
      )}
      {bt && bPts.length > 0 && (
        <Panel title="Backtest (held-out 2025), not a forecast" subtitle="Predictions for days the model did not see; actual versus predicted.">
          <BacktestChart points={bPts} shutdownDates={shutdownDateSet(bt.plannedShutdownDaysInHoldout)} uom={m.uom} label={`${m.materialId} backtest 2025`} height={280} />
        </Panel>
      )}
      {!fPts.length && !bPts.length && !err && fc && <Notice>No forecast or backtest series is published for this material.</Notice>}
    </div>
  )
}
