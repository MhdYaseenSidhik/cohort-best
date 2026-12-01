# Item 10 (Accessibility) re-review of PR #3

Measured against the preview (production build) at 390 and 1440 wide, light and dark, on 7 screens (28 views). Raw data: `review/a11y-recheck.json`; probes: `review/*.mjs`. Screenshots are not committed.

## Result: item 10 still FAILS (1 defect, 2 minor notes)

| Control | 390 (touch, need >= 40) | 1440 | Verdict |
| --- | --- | --- | --- |
| Info (definition) icon buttons | 40x40 | 36x36 | Pass |
| Sort header buttons | >= 40x40 | >= 36x36 | Pass |
| Checkboxes (wrapping label) | 160x40 | 233x36 | Pass |
| Segmented radios | 40x40 | min 40x32 | Pass (32px on desktop pointer) |
| Chart toolbar (pan, zoom, reset) | 40x40 | 36x36 | Pass |
| Chart slider handle | 40 px | 20 px | Pass on touch, 20 px on desktop |
| Selects, month inputs, nav links | 40 high | 36 high | Pass |
| **Drill-down table rows (tr tabindex=0)** | **586x38** | 956x38 | **FAIL at 390** |

## Keyboard and focus
- Every interactive element is reached by Tab on every screen (skip link first). Visible 2px focus ring on all stops, including month inputs (input ring plus picker indicator) and checkboxes (ring on the styled box).
- Chart: focusable, 2px ring, `+`/`-` zoom and arrows pan change the chart; Home restoring the range is inconsistent between probes (see defect 2).
- Drill rows: Enter drills down, **Space does nothing**, and the row is a bare `tr` with tabindex and no role or button inside.

## Remaining defects
1. Drill-down rows are 38px high at 390 (needs 40) with no button semantics. Fix: min row height 40px on phones (`.td` padding or `tr` min-height), and a real button/link in the first cell, or `role="button"`; handle Space as well as Enter.
2. (Minor, probes disagree) Chart `Home` key: chartkeys.mjs reports it does not restore the initial range on any chart; slider.mjs reports it does on forecast and desktop. Treat as unconfirmed; the Reset range button works.
3. (Minor) Slider handle is 20px at 1440; acceptable for a pointer, below 40px if a touch laptop is in scope.

Not verified: screen reader, real touch device, no CI.

## Fix for item 10 (drill-down rows)

- Rows that drill down now hold a real `<button type="button" class="row-button">` in the first cell, named through `rowLabel` (for example "Drill down into material group Mechanical"). The `tr` no longer carries `tabindex`. Enter and Space are native button behaviour; the cell click bubbles to the row handler, so a pointer click anywhere on the row still works.
- Clickable rows are at least 40px high (`--control-lg`) at every width. Measured: 41px at 390 and 1440, light and dark, on the group list, the material list and the KPI scorecard (scorecard rows are 56px).
- Measured with `review/rowfix.mjs`: Space on a group button opens its materials, Enter on a material button opens the detail, the focus ring is 2px, there is no horizontal overflow and no console error.
- Chart `Home` key: not guaranteed. In `review/home-final.mjs` it restores the range at 1440 (consumption and forecast) but not at 390. The supported route is the **Reset range** button in the chart's date range controls, which the earlier recheck found working; `home-final.mjs` could not confirm it by pixel comparison, because clicking the button moves focus off the chart and the focus ring changes the image. The keyboard route for panning and zooming (arrows, + and -) is unchanged.
