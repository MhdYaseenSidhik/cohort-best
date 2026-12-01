# Dashboard plan

Source: `public/data/` only (schemaVersion 4, asOf 2025-12-31; see DATA_PROFILE.md). Every screen shows `manifest.disclaimer` and the as-of date in a fixed footer band. Quantity is the primary measure, INR secondary. A quantity is never added across units (EA, SET, L): every quantity view is per unit, chosen with a unit selector (default EA) or shown as one figure per unit.

Global filters (URL query string, shared by link): `plant` (All plants | HZL_DEMO_01), `type` (dims.materialTypes), `group` (dims.materialGroups), `crit` (dims.criticality), `from` / `to` (month range, YYYY-MM), plus `view`, `uom`, `h` (horizon 90|180|365). The All plants view of files other than kpis.json sums real plants (only one in the data); for kpis.json it shows the ALL_PLANTS rows as published, never a sum.

Number formats: INR in lakh / crore (₹1.25 Cr, ₹4.3 L) with the full value in the tooltip (`title` / chart tooltip); quantities with grouping and the unit; percentages one decimal; days one decimal.

States on every screen: loading = skeleton in the final layout; error = inline message naming the file and the reason with a Retry button; empty = says what would appear and offers "Reset filters".

## 1. Overview (Module A)
Purpose: portfolio health at a glance. Data: `kpis.json` (plant rows; ALL_PLANTS when All plants), `materials.json`, `reorder.json`.
- KPI tiles (latest month = manifest.asOf month, 2025-12), each with definition (catalog), unit, sparkline of the last 12 months, delta vs prior month (coloured by direction), as-of date: GROSS_INVENTORY_VALUE_INR, GROSS_INVENTORY_QTY (quantity first, noted as mixed-unit count of the source KPI), NON_MOVING_VALUE_INR, SLOW_MOVING_VALUE_INR, OBSOLETE_VALUE_INR, DAYS_ON_HAND, INVENTORY_TURNOVER, CRITICAL_SPARE_AVAILABILITY_PCT, STOCKOUT_LINES. Excess value, potential inventory reduction and working-capital opportunity have no KPI code in the catalog: shown as "Not in data" tiles listed in GAPS, never computed.
- Understock count: materials.json rows with inventoryStatus UNDERSTOCK (count); critical shortage count likewise.
- Banner: "KPI tiles are plant values and are not filtered by type, group or criticality" when any of those filters is set.
- Top alerts: reorder rows with priority HIGH sorted by criticality (VITAL first), then estimatedValueInr desc, limit 5: material, group, recommended qty + unit, PR date, value; plus materials with inventoryStatus CRITICAL_SHORTAGE among VITAL.
- Empty: no alerts -> "No high-priority reorders".

## 2. KPI scorecard
Table of all 25 catalog KPIs: label, definition, unit, latest value (asOf month), prior month value and change, same month last year value and change, 48-month sparkline (kpis.json, plant rows or ALL_PLANTS). Change coloured per `direction` (lower_is_better: fall is green; higher_is_better: rise is green; neutral grey). Filter: plant switch, month range for the sparkline. Sort by label or direction. Click a row opens a larger monthly trend chart with prior-year overlay.

## 3. Inventory health and drill-down
Data: `inventory_summary.json`, `materials.json`.
- Breakdown panels (bar charts + small tables): by inventory status, criticality, ABC class, movement class, material type; each shows material count, available quantity (per unit, never added across units) and value INR. The unit selector chooses the quantity unit shown; value INR is across all units because it is monetary.
- Drill-down: plant -> material group (table: group, unit, materials, quantity, value, share of value) -> material list for the group (virtualised table: id, description, criticality, ABC/XYZ, status, quantity+unit, days on hand, value INR; sortable) -> material detail (stock, safety / reorder / max stock, trailing-12M demand, classification, reorder recommendation if any, 12-month forecast total and band chart if present, backtest chart for 2025). Breadcrumb "All plants > Plant > Group > Material" navigates back.
- Filters: type, group, criticality. No match -> empty state.

## 4. Replenishment
Data: `reorder.json`. Table of 18 recommendations: priority badge, material, group, criticality, recommended PR date, recommended quantity + unit, estimated value INR, available quantity, open PR / PO quantity, reason (expandable), shutdown id flag. Filters: priority, criticality, group, shutdown-linked only. Totals row: count, value INR, and quantity per unit (one figure per unit). Sort by any column.

## 5. Daily consumption
Data: `consumption_daily.json` (lazy loaded, about 11.5 MB). Unit selector (EA / SET / L, only units present, default EA). Daily net consumption for the selected unit, filtered by group and material (material drop-down limited to the unit); line chart with date-range brush (dataZoom), 7-day and 30-day moving averages (computed from the rows displayed), monthly totals bar chart, KPI cards: total in range, average per day, peak day. Planned shutdown periods shaded: historical ones are the dates in `forecast_holdout.json.plannedShutdownDaysInHoldout` (2025) — the only shutdown days the files list for the past; other years are not shaded and noted in GAPS. Month-range filter sets the brush.

## 6. Demand forecast (Module B), daily
Data: `forecast.json` (lazy), `consumption_daily.json` (last 90 days of actuals), `manifest.forecast`.
- Horizon selector 3 / 6 / 12 months from `forecast.horizons` (90 / 180 / 365 days). Unit selector (EA default).
- Horizon totals: one tile per unit (EA, SET, L) from `totalsByGroup` filtered to days = horizon (sums of rows; verified against `totals`). Tables by material group (`totalsByGroup`), material type and material (sums of `totals` rows for that days, per unit; never recomputed from daily rows). Dates covered and horizon in days and months shown ("2026-01-01 to 2026-03-31, 90 days, 3 months").
- Daily chart: last 90 days of actuals (grey line) then forecast days up to the horizon for the selected unit (`byGroupDay` summed over groups of that unit; for a selected material, `rows` with its lower–upper band; for a group, no band because quantiles cannot be summed — stated). Planned shutdown days (`plannedShutdownDays`) shaded with the note "The model was not given these days; expect real consumption on them to be far lower than forecast".
- Monthly totals: `byGroupMonth` per unit, partial months flagged by `days` < days in month (e.g. a horizon cut) as "n days".
- Model card (manifest.forecast): experiment id, createdAt, model, metric RMSE, leaderboard top 3 (holdout leaderboard), verdict, caveats.
- Backtest tab (always badge "BACKTEST — held-out 2025, not a forecast"): MAE, WAPE, WAPE of 90 / 180 / 365-day totals, actual vs predicted daily line for the selected unit (`byGroupDay`), monthly actual vs predicted (`byPlantMonth` is mixed units, so monthly is derived from `byGroupDay` per unit), the shutdown-day comparison (actual vs predicted per material-day) and the shutdown days shaded; material-level series with band from `series`.
- If `available` false: show `reason` and the backtest only.

## 7. Plan versus actual
Data: `plan_vs_actual.json` (value-based INR; labelled so). Monthly plan, PO, GR (grouped bars), variance (line) for the range; by plant and by material group tables with plan, PO, GR, variance INR and %. Variance % null (plan = 0) shown as "n/a". Filters: type, group, shutdown-driven only.

## Component and file layout
`src/data` (types, loader `loadDataset(name)`, selectors, format), `src/components` (one chart / table / panel per file), `src/pages` (compose only), `src/styles/tokens.css`.

## GAPS
1. **Excess value, potential inventory reduction and working-capital opportunity** have no KPI code in `kpis.json.catalog`; the tiles say "Not in data" and nothing is computed.
2. **Non-moving, slow-moving and obsolete** value and share KPIs are 0 in every month and the only movement class is ACTIVE, so those tiles show 0 as published. STOCKOUT_LINES is 0 or 1 (peak 1 for the plant).
3. **One plant only** is published (HZL_DEMO_01). The ALL_PLANTS KPI rows are the source's portfolio values and include more stock lines (100 vs 50) than the plant files, so the All plants KPI view is not reconcilable with the other screens.
4. **Mixed units**: `byPlantDay` and `byPlantMonth` in forecast.json (and `GROSS_INVENTORY_QTY` / `CONSUMPTION_QTY` KPIs) mix EA, SET and L; the dashboard uses the per-unit `byGroup*` tables and labels the KPI quantities as source figures, not additive across units.
5. **Planned shutdowns are listed only for 2025 (holdout) and 2026 (forecast)**; shutdown days for 2022–2024 are not in the files, so earlier consumption cannot be shaded.
6. **The model was not given future shutdown dates**: the forecast overstates shutdown days (backtest: 233.4 predicted vs 38.5 actual per material-day).
7. **Context Flow `generalization.verdict`** was not read back by the data agent; `manifest.forecast.verdict` is the data agent's assessment and is shown as such. Feature importance of the covariates is 0.
8. **No band on group, type or plant totals** (quantiles cannot be summed); the band is shown per material only.
9. **No 2026 actuals** exist (data ends 2025-12-31), so the forecast cannot be compared with outturn.
10. **Reorder**: all 18 recommendations carry the same PR date (2025-12-31); no lead-time or supplier fields.
11. **No backcast** rows (`backcastIncluded` false).
12. **Material-type names** equal their codes (no data dictionary); `plan_vs_actual` covers 2024-01..2025-12 only.
13. **Data PRs #1 and #2 are not merged**; the dashboard was built on a branch that contains both.
