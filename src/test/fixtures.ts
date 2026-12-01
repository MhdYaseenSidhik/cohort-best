import type { DatasetMap } from '../data/types'

const mk = (id: string, group: string, uom: string) => ({ materialId: id, group, uom })
const MATS = [mk('M1', 'FILTERS', 'EA'), mk('M2', 'FASTENERS', 'SET')]

const days = (from: number, n: number) => Array.from({ length: n }, (_, i) => `2026-01-${String(from + i).padStart(2, '0')}`)
const hist = (from: number, n: number) => Array.from({ length: n }, (_, i) => `2025-12-${String(from + i).padStart(2, '0')}`)

export const fixtures: DatasetMap = {
  manifest: {
    schemaVersion: 4, generatedAt: '2026-12-01T11:25:00Z', asOf: '2025-12-31', disclaimer: 'Simulated POC figure. Fixture.', plant: 'P1', backcastIncluded: false,
    files: [],
    forecast: {
      experimentId: 'exp1', experimentCreatedAt: '2026-12-01T10:14:02.462Z', problemType: 'time_series', granularity: 'day', predictionLength: 365, seriesCount: 2, preset: 'best',
      bestModel: 'WeightedEnsemble', metric: { name: 'RMSE', value: 57.1 }, backtestError: { mae: 43, wape: 0.12, totalsWape: { '90': 0.022, '180': 0.015, '365': 0.0152 } },
      verdict: 'acceptable_with_caveats', verdictReasons: ['Backtest only.'], forecastAssetId: 'a1', forecastFrom: '2026-01-01', forecastTo: '2026-12-31',
    },
  },
  dims: {
    plants: [{ plantId: 'P1', name: 'Plant One', type: 'MINE', region: 'N' }],
    materialGroups: [{ code: 'FILTERS', name: 'Filters', uom: 'EA' }, { code: 'FASTENERS', name: 'Fasteners', uom: 'SET' }],
    materialTypes: [{ code: 'ZSPR', name: 'ZSPR' }], criticality: [{ code: 'VITAL', name: 'Vital' }], movementClasses: ['ACTIVE'], inventoryStatuses: ['NORMAL', 'UNDERSTOCK'],
  },
  kpis: {
    catalog: [
      { code: 'GROSS_INVENTORY_VALUE_INR', label: 'Gross inventory value', uom: 'INR', direction: 'neutral', definition: 'Total stock value.' },
      { code: 'DAYS_ON_HAND', label: 'Days on hand', uom: 'DAYS', direction: 'lower_is_better', definition: 'Days of cover.' },
      { code: 'INVENTORY_TURNOVER', label: 'Inventory turnover', uom: 'RATIO', direction: 'higher_is_better', definition: 'Turns per year.' },
    ],
    rows: ['2024-12', '2025-11', '2025-12'].flatMap((month, i) => ['P1', 'ALL_PLANTS'].flatMap((plantId) => [
      { month, plantId, kpiCode: 'GROSS_INVENTORY_VALUE_INR', value: 100_000_000 - i * 1_000_000, scenario: 's' },
      { month, plantId, kpiCode: 'DAYS_ON_HAND', value: 50 - i * 2, scenario: 's' },
      { month, plantId, kpiCode: 'INVENTORY_TURNOVER', value: 6 + i, scenario: 's' },
    ])),
  },
  inventory_summary: {
    asOf: '2025-12-31',
    rows: [
      { plantId: 'P1', materialGroup: 'FILTERS', materialType: 'ZSPR', uom: 'EA', criticality: 'VITAL', movementClass: 'ACTIVE', inventoryStatus: 'NORMAL', abcClass: 'A', materials: 1, availableQty: 100, valueInr: 5_000_000 },
      { plantId: 'P1', materialGroup: 'FASTENERS', materialType: 'ZSPR', uom: 'SET', criticality: 'VITAL', movementClass: 'ACTIVE', inventoryStatus: 'UNDERSTOCK', abcClass: 'B', materials: 1, availableQty: 20, valueInr: 1_000_000 },
    ],
  },
  materials: {
    asOf: '2025-12-31',
    rows: MATS.map((m, i) => ({
      materialId: m.materialId, plantId: 'P1', description: `Material ${m.materialId}`, materialGroup: m.group, materialType: 'ZSPR', uom: m.uom, criticality: 'VITAL', abcClass: 'A', xyzClass: 'X',
      movementClass: 'ACTIVE', inventoryStatus: i ? 'UNDERSTOCK' : 'NORMAL', availableQty: 100, valueInr: 5_000_000, daysOnHand: 30, daysSinceLastConsumption: 0, safetyStockQty: 10, reorderPointQty: 50, maxStockQty: 200, trailing12mDemandQty: 900,
    })),
  },
  reorder: {
    asOf: '2025-12-31',
    rows: [{ recommendationId: 'R1', materialId: 'M1', plantId: 'P1', materialGroup: 'FILTERS', materialType: 'ZSPR', uom: 'EA', criticality: 'VITAL', priority: 'HIGH', recommendedPrDate: '2025-12-31', recommendedQty: 500, estimatedValueInr: 12_500_000, availableQty: 100, openPrQty: 0, openPoQty: 0, safetyStockQty: 10, reorderPointQty: 50, reason: 'Below reorder point.', shutdownId: 'SD1' }],
  },
  plan_vs_actual: {
    basis: 'value_inr', note: 'Value-based (INR).',
    rows: [{ month: '2025-12', plantId: 'P1', materialGroup: 'FILTERS', materialType: 'ZSPR', uom: 'EA', shutdownDriven: false, planValueInr: 100, actualPoValueInr: 80, actualGrValueInr: 70, varianceInr: 20, variancePct: 20 }],
  },
  consumption_daily: {
    from: '2025-12-01', to: '2025-12-31', uom: null,
    rows: hist(1, 31).flatMap((date, i) => MATS.map((m) => ({ date, plantId: 'P1', materialId: m.materialId, materialGroup: m.group, materialType: 'ZSPR', uom: m.uom, netConsumption: 10 + i }))),
  },
  forecast_holdout: {
    kind: 'backtest', granularity: 'day', note: 'Backtest', experimentId: 'exp1', predictionLength: 365, holdoutFrom: '2025-01-01', holdoutTo: '2025-01-03',
    metric: { name: 'RMSE', value: 57.1 },
    error: { mae: 43, wape: 0.12, totals: [{ days: 90, wape: 0.022 }, { days: 180, wape: 0.015 }, { days: 365, wape: 0.0152 }], shutdownDays: { actualAvg: 38, predictedAvg: 233, days: 1, nonShutdownActualAvg: 379, nonShutdownPredictedAvg: 360 } },
    leaderboard: [{ model: 'WeightedEnsemble', metric: 57.1 }, { model: 'DirectTabular', metric: 79.6 }, { model: 'SeasonalNaive', metric: 79.9 }],
    byPlantDay: [], byPlantMonth: [],
    byGroupDay: ['2025-01-01', '2025-01-02', '2025-01-03'].flatMap((date) => MATS.map((m) => ({ plantId: 'P1', materialGroup: m.group, uom: m.uom, date, actual: 10, predicted: 12 }))),
    plannedShutdownDaysInHoldout: [{ plantId: 'P1', date: '2025-01-02', shutdownId: 'SD0' }],
    series: ['2025-01-01', '2025-01-02', '2025-01-03'].flatMap((date) => MATS.map((m) => ({ seriesId: m.materialId, materialId: m.materialId, plantId: 'P1', materialGroup: m.group, materialType: 'ZSPR', uom: m.uom, date, actual: 10, predicted: 12, lower: 8, upper: 16 }))),
  },
  forecast: {
    available: true, reason: null, kind: 'forecast', granularity: 'day', experimentId: 'exp1', predictionLength: 365, forecastFrom: '2026-01-01', forecastTo: '2026-12-31',
    horizons: [{ label: '3 months', days: 90 }, { label: '6 months', days: 180 }, { label: '12 months', days: 365 }], note: 'The model was not given shutdown dates.',
    plannedShutdownDays: [{ plantId: 'P1', date: '2026-01-03', shutdownId: 'SD2' }],
    totals: MATS.flatMap((m) => [90, 180, 365].map((d) => ({ seriesId: m.materialId, materialId: m.materialId, plantId: 'P1', materialGroup: m.group, materialType: 'ZSPR', uom: m.uom, days: d, predicted: d * (m.uom === 'EA' ? 10 : 1) }))),
    byPlantDay: [], byPlantMonth: [],
    byGroupDay: days(1, 5).flatMap((date, i) => MATS.map((m) => ({ plantId: 'P1', materialGroup: m.group, uom: m.uom, date, dayAhead: i + 1, predicted: 10 }))),
    byGroupMonth: [],
    rows: days(1, 5).flatMap((date, i) => MATS.map((m) => ({ seriesId: m.materialId, materialId: m.materialId, plantId: 'P1', materialGroup: m.group, materialType: 'ZSPR', uom: m.uom, date, dayAhead: i + 1, predicted: 10, lower: 7, upper: 13 }))),
  },
}
