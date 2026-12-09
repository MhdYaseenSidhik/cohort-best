# Dashboard acceptance suite

Automates the acceptance criteria for the sample inventory dashboard
(`dashboard.html` + `dashboard_data.json`), served exactly as the Preview
serves it: static files over `python3 -m http.server`.

## Run it

```bash
npm install          # @playwright/test only; Chromium is already on the image
npm test             # playwright test  — 29 cases
npm run test:data    # python3 validate_dashboard_data.py — standalone data gate
```

`playwright.config.js` starts `python3 -m http.server` itself (port
`$DASHBOARD_PORT`, default 8731) and waits for `/dashboard.html` before the
first spec, so there is no separate "start the server" step and no fixed sleep.

## What is covered

| Spec | Acceptance criterion |
|---|---|
| `dataset.spec.js` | `dashboard_data.json` is 20 rows, exactly the columns Material / Plant / Month / Issued Qty / Stock Qty, every Month inside Jan–Dec 2025, all 12 months covered, quantities non-negative integers |
| `serving.spec.js` | `dashboard.html`, `index.html` and the JSON each return 200; no console, page or request errors; the JSON is fetched at runtime (one real network request) and is **not** inlined in the markup; the page renders a substituted payload, proving it has no baked-in copy; the fetch-failure state renders on HTTP 500, on an aborted request and on malformed JSON |
| `dashboard.spec.js` | 4 KPI cards reconcile to the JSON aggregates; the chart emits 12 bars Jan→Dec in calendar order summing to total issued; the Plant filter and the search box each narrow the table **and** re-render KPIs and chart; they compose; a no-match term shows the empty state; clearing — by button, by emptying the box, by re-selecting All plants — restores the full set |

## The rule this suite follows

**No expected total is hard-coded.** `e2e/fixtures/dataset.js` reads
`dashboard_data.json` from disk and derives every figure — KPI aggregates,
per-month chart totals, each filtered subset — using the page's own filter
semantics. The suite therefore asserts that *the page agrees with the data
file*, and keeps testing the right thing when the sample dataset is
regenerated. It also picks its fixtures from the data: the plant it filters on
is one that genuinely narrows the set, and the search term is a material that
genuinely appears on more than one row.

`e2e/fixtures/dashboard-page.js` reads KPI labels and values with
`textContent`, **not** `innerText`: the cards carry `text-transform:uppercase`,
which `innerText` applies and `textContent` does not — `innerText` would
compare against the painted casing instead of the authored one.
