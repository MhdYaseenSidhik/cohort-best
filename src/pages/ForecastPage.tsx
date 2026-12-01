import { useMemo } from 'react'
import { BacktestView } from '../components/forecast/BacktestView'
import { ForecastView } from '../components/forecast/ForecastView'
import { ModelCard } from '../components/forecast/ModelCard'
import { Segmented, Select } from '../components/ui/Controls'
import { ErrorBlock, Gate } from '../components/ui/States'
import { Notice, PageHeader } from '../components/ui/Panel'
import { forecastUnits, HORIZON_MONTHS } from '../data/forecast'
import { unitsPresent } from '../data/inventory'
import { useCore } from '../state/DataContext'
import { useParam } from '../state/url'
import { useDataset } from '../state/useDataset'
import { useFilters } from '../state/useFilters'
import type { Forecast, ForecastHoldout } from '../data/types'

function Body({ fc, h }: { fc: Forecast; h: ForecastHoldout }) {
  const { manifest } = useCore()
  const cons = useDataset('consumption_daily')
  const [f] = useFilters()
  const [tab, setTab] = useParam('tab', 'forecast')
  const [hParam, setH] = useParam('h', '365')
  const [uomParam, setUom] = useParam('uom', 'EA')
  const [material, setMaterial] = useParam('mat', 'ALL')
  const horizons = fc.horizons.length ? fc.horizons : []
  const days = horizons.some((x) => String(x.days) === hParam) ? Number(hParam) : (horizons[horizons.length - 1]?.days ?? 365)
  const units = fc.available ? forecastUnits(fc) : unitsPresent(h.series)
  const uom = units.includes(uomParam) ? uomParam : units[0]
  const mats = useMemo(() => {
    const src = fc.available ? fc.totals.filter((t) => t.days === days) : h.series.filter((s) => s.date === h.holdoutFrom)
    return [...new Set(src.filter((t) => t.uom === uom && (f.type === 'ALL' || t.materialType === f.type) && (f.group === 'ALL' || t.materialGroup === f.group)).map((t) => t.materialId))].sort()
  }, [fc, h, days, uom, f.type, f.group])
  const mat = mats.includes(material) ? material : 'ALL'
  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="View" value={tab} options={[{ value: 'forecast', label: 'Forecast' }, { value: 'backtest', label: 'Backtest' }]} onChange={setTab} />
        {tab === 'forecast' && fc.available && (
          <Segmented label="Forecast horizon" value={String(days)} options={horizons.map((x) => ({ value: String(x.days), label: `${HORIZON_MONTHS[x.days] ?? x.days} months` }))} onChange={setH} />
        )}
        <Segmented label="Quantity unit" value={uom} options={units.map((u) => ({ value: u, label: u }))} onChange={setUom} />
        <div className="w-56 max-w-full"><Select label="Material" value={mat} onChange={setMaterial} options={[{ value: 'ALL', label: `All materials in ${uom}` }, ...mats.map((m) => ({ value: m, label: m }))]} /></div>
      </div>
      {tab === 'forecast' ? (
        fc.available ? (
          cons.status === 'ready' ? <ForecastView fc={fc} cons={cons.data} days={days} uom={uom} group={f.group} type={f.type} material={mat} />
            : cons.status === 'error' ? <ErrorBlock title="Could not load daily consumption" message={cons.message} onRetry={cons.retry} />
              : <div role="status" aria-label="Loading daily consumption" className="skeleton h-64" />
        ) : (
          <Notice tone="warn" title="No forecast available.">{fc.reason ?? 'The forecast file reports available: false.'} The backtest is still shown below.</Notice>
        )
      ) : null}
      {(tab === 'backtest' || !fc.available) && <BacktestView h={h} uom={uom} group={f.group} material={mat} />}
      <ModelCard manifest={manifest} holdout={h} />
    </>
  )
}

export default function ForecastPage() {
  const fc = useDataset('forecast')
  const hold = useDataset('forecast_holdout')
  return (
    <>
      <PageHeader title="Demand forecast" description="Daily demand forecast per material for 3, 6 and 12 months (90, 180, 365 days), with its band, planned shutdown days and the backtest that tells how far to trust it." />
      <Gate state={fc} label="forecast">{(a) => <Gate state={hold} label="backtest">{(b) => <Body fc={a} h={b} />}</Gate>}</Gate>
    </>
  )
}
