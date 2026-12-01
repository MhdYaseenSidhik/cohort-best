# Data profile (public/data/, schemaVersion 4, asOf 2025-12-31)

Produced by `npm run profile` (`scripts/profile.mjs`); every figure below was computed from the files.
Scope: plant **HZL_DEMO_01** only, material types ZSPR and ZSPN, 50 materials, 12 material groups, 3 units of measure (EA, SET, L).

| File | Rows | Notes |
|---|---|---|
| manifest.json | 9 files | schemaVersion 4 = SCHEMA.md 4. generatedAt 2026-12-01T11:25:00Z, asOf 2025-12-31, disclaimer present, `forecast` block present. Per-file row counts match the arrays (kpis 2092, inventory_summary 46, materials 50, reorder 18, plan_vs_actual 687, consumption_daily 73,050, forecast 18,250, forecast_holdout 18,250). |
| dims.json | 1 plant, 12 groups, 2 types, 3 criticalities, 1 movement class (ACTIVE), 3 statuses | Material groups carry `uom`; criticality carries `serviceLevelPct` (99/95/90). Type names equal codes. |
| kpis.json | 2,092 rows, 25 catalog KPIs | Plants: HZL_DEMO_01 and ALL_PLANTS. Months 2022-01..2025-12 (48). Some KPIs start later (37 months). No nulls. One scenario (SIMULATED_BASELINE). |
| inventory_summary.json | 46 rows | Total value INR 4,767,976,378.26 (= materials.json total). Statuses CRITICAL_SHORTAGE / NORMAL / UNDERSTOCK. Criticality VITAL / ESSENTIAL / DESIRABLE. ABC A/B/C. Only movement class ACTIVE. |
| materials.json | 50 rows | No nulls. One row per material. |
| reorder.json | 18 rows | Priorities HIGH / MEDIUM / LOW. All recommendedPrDate = 2025-12-31. 4 rows carry a shutdownId. Estimated value INR 3,373,149,208.12. |
| plan_vs_actual.json | 687 rows | Months 2024-01..2025-12 (24). `basis` = value_inr. variancePct is null on 75 rows (plan = 0). |
| consumption_daily.json | 73,050 rows | 2022-01-01..2025-12-31, 1,461 days x 50 materials, dense. `uom` top-level null (mixed). Values 23..400, no negatives. Published per material (about 11.5 MB). |
| forecast_holdout.json | 18,250 series rows, 365 byPlantDay, 12 byPlantMonth, 4,380 byGroupDay | `kind` = backtest. Holdout 2025-01-01..2025-12-31. Band lower/upper present on every row. 23 planned shutdown days inside the holdout. |
| forecast.json | `available` = true, 18,250 rows, 150 totals, 36 totalsByGroup, 365 byPlantDay, 12 byPlantMonth, 4,380 byGroupDay, 144 byGroupMonth | 2026-01-01..2026-12-31, predictionLength 365, horizons 90 / 180 / 365. 23 plannedShutdownDays (SD0049 2026-03-20..2026-04-03, SD0050 2026-09-16..2026-09-23). No negative predictions. |

## Model (manifest.forecast)
Experiment 6b0e9deab3230c0322ad966a, created 2026-12-01T10:14:02.462Z, preset best, 50 series, best model WeightedEnsemble, RMSE 57.109711.
Leaderboard: WeightedEnsemble 57.11, DirectTabular 79.60, SeasonalNaive 79.97, PatchTST 80.68, TemporalFusionTransformer 81.02.
Backtest: daily MAE 42.98, daily WAPE 12.0%; WAPE of totals 2.2% (90 d), 1.5% (180 d), 1.5% (365 d). Shutdown days (23): actual 38.45 vs predicted 233.43 per material-day (non-shutdown days 379.43 vs 360.51).
The `verdict` in the manifest is the data agent's own assessment; the Context Flow `generalization.verdict` was not read back (see GAPS).

## Forecast totals per unit (forecast.json totalsByGroup summed per uom; matches totals rows)
| Unit | 90 d | 180 d | 365 d |
|---|---|---|---|
| EA | 1,443,314 | 3,017,787 | 6,248,390 |
| SET | 63,095 | 131,789 | 272,673 |
| L | 62,772 | 131,518 | 272,355 |

`totalsByPlant` mixes units (6,793,418 at 365 d) and is never displayed as a quantity.

## Contract checks
- manifest.schemaVersion (4) equals SCHEMA.md (4): pass.
- Required fields present on every file: pass. Dates `YYYY-MM-DD`, months `YYYY-MM`: pass.
- Contract deviations to note: `forecast.json.byPlantDay/byPlantMonth` mix units (documented in SCHEMA.md); `manifest.forecast.verdict` is not the Context Flow field.
- Source-side figures: PR #1 (data refresh) and PR #2 (forecast) are open and not merged; this branch is built on the merged content of both.
