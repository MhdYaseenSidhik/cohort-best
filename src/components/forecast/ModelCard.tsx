import { formatDate, formatFractionPct, formatNum, titleCase } from '../../data/format'
import type { ForecastHoldout, Manifest } from '../../data/types'
import { Badge } from '../ui/Controls'
import { Panel } from '../ui/Panel'

/** Model, metric and backtest errors from manifest.json; leaderboard top 3 from forecast_holdout.json. */
export function ModelCard({ manifest, holdout }: { manifest: Manifest; holdout: ForecastHoldout | null }) {
  const m = manifest.forecast
  if (!m) return null
  return (
    <Panel title="Model and backtest errors" subtitle={`Experiment ${m.experimentId} · created ${formatDate(m.experimentCreatedAt.slice(0, 10))} · preset ${m.preset ?? 'n/a'} · ${m.seriesCount} series · daily, ${m.predictionLength}-day prediction length`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">Best model {m.bestModel}</Badge>
        <Badge>{m.metric.name} {formatNum(m.metric.value, 2)}</Badge>
        <Badge tone="info" title="The data agent's assessment, not the Context Flow generalization.verdict field">Verdict: {titleCase(m.verdict).toLowerCase()}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ['Daily MAE', formatNum(m.backtestError.mae, 2)],
          ['Daily WAPE', formatFractionPct(m.backtestError.wape)],
          ['WAPE of 90-day totals', formatFractionPct(m.backtestError.totalsWape['90'])],
          ['WAPE of 180-day totals', formatFractionPct(m.backtestError.totalsWape['180'])],
          ['WAPE of 365-day totals', formatFractionPct(m.backtestError.totalsWape['365'])],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md bg-s2 p-3"><dt className="text-xs text-t2">{k}</dt><dd className="num text-lg font-semibold text-t1">{v}</dd></div>
        ))}
      </dl>
      <p className="text-xs text-t3">Errors are backtest errors on the held-out days {holdout ? `${formatDate(holdout.holdoutFrom)} to ${formatDate(holdout.holdoutTo)}` : 'of 2025'}, not errors of the forecast.</p>
      {holdout && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-t1">Leaderboard, top 3 ({holdout.metric.name}, lower is better)</h3>
          <ol className="flex flex-col gap-1 text-sm">
            {holdout.leaderboard.slice(0, 3).map((l, i) => <li key={l.model} className="flex justify-between gap-4 border-b border-line py-1"><span>{i + 1}. {l.model}</span><span className="num text-t2">{formatNum(l.metric, 2)}</span></li>)}
          </ol>
        </div>
      )}
      <ul className="list-disc pl-4 text-xs text-t2">{m.verdictReasons.map((r) => <li key={r}>{r}</li>)}</ul>
    </Panel>
  )
}
