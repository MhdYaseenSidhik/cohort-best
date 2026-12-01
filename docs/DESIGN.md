# Design direction

No design or brand file exists in the repository, so this is the direction: **Stripe-dense, Linear-calm** — an enterprise, data-dense, calm interface with one indigo accent.

All values live in `src/styles/tokens.css` and are mapped into the Tailwind theme (`tailwind.config.js`). Components use the theme classes (`bg-s1`, `text-t2`, `border-line`, `p-4` …) and never a literal colour, size or spacing. Charts read their colours from the same variables at runtime (`src/components/chart/useChartTheme.ts`).

- **Type**: Inter / system-ui stack, scale 12 / 14 / 16 / 20 / 24 / 32, tabular numerals (`.num`) for every figure. Hierarchy comes from size, weight and colour (`text-t1` / `t2` / `t3`).
- **Space**: 4px scale 4 / 8 / 12 / 16 / 24 / 32 / 48. Page max width 1280px, centred.
- **Surfaces**: app background, three surface steps, 1px borders at 12% alpha. Dark theme uses lighter surfaces for depth, not shadows.
- **Colour**: one accent (indigo) for primary actions, selection and focus; semantic success, warning, danger, info. KPI deltas use success / danger only for directional KPIs; neutral KPIs stay grey. Shutdown shading uses the amber `shutdown` token.
- **Chart palette**: eight categorical series colours, re-tuned for dark. Actuals are slate, forecast is the accent, backtest predictions are teal, so a backtest never looks like a forecast.
- **Controls**: heights 32 / 36 / 40, radii 6 and 10, 2px accent focus ring with 2px offset, hover / active / disabled states. Touch targets 40px on the phone layout.
- **Elevation**: three levels (`e1` cards, `e2` popovers, `e3` dialogs).
- **Motion**: 180ms ease-out; reduced-motion honoured.
- **Themes**: `[data-theme]` on `<html>`; follows the system until the toggle is used, then the choice is stored.
- **States**: skeletons in the final layout, inline errors with retry, empty states with a reset action.
