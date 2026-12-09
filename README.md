# cohort-best

## Inventory health dashboard (sample)

A static, dependency-free dashboard over a sample stores-and-spares dataset
(material types ZSPR and ZSPN, Jan–Dec 2025).

| File | What it is |
| --- | --- |
| `dashboard_data.json` | 20-row sample dataset: `Material`, `Plant`, `Month`, `Issued Qty`, `Stock Qty` |
| `dashboard.html` | The page. Fetches `dashboard_data.json` at runtime — no data is inlined |

### Run it

From the folder that holds both files:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/dashboard.html>.

The page must be served over HTTP. Opening it from the filesystem (`file://…`)
makes the browser block the `fetch`, and the page shows its error panel saying so.

### What is on the screen

- **Four KPI cards** — total issued qty, total stock qty, distinct materials,
  distinct plants. Each card carries its definition and the baseline/period it was
  computed over, and all four recompute from the rows currently in view.
- **Bar chart** — issued quantity aggregated by month in calendar order (Jan→Dec),
  so an empty month stays visible as a gap rather than being dropped.
- **Table** — every row in view, with a free-text search box matching material,
  plant or month.
- **Plant dropdown** — populated from the data, with an "All plants" option.

Search and plant filter apply together and re-render the cards, the chart and the
table from the same filtered set, so the headline always reconciles with the
drill-down beneath it.

### Data notes

The figures are **sample data for demonstration**, not an ERP extract — they are not
reconciled against SAP and must not be quoted as measured inventory performance.

Quantities are parsed tolerantly (thousands separators and stray whitespace are
stripped); a row whose `Month` is not a recognisable month name is still listed in
the table and counted in the KPI cards, but is excluded from the monthly chart,
which is the only aggregation that needs a calendar position.
