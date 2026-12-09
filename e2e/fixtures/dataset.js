// Single source of truth for every expectation in the acceptance suite.
//
// Nothing here is a hard-coded total: each expected figure is DERIVED from
// dashboard_data.json on disk, so the suite checks that the page agrees with
// the data file rather than with numbers a test author typed in. When the
// sample dataset is regenerated the suite keeps testing the right thing.
const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "..", "dashboard_data.json");

const COLUMNS = ["Material", "Plant", "Month", "Issued Qty", "Stock Qty"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const VALID_MONTHS = MONTHS.map((m) => `${m} 2025`);

const rawText = fs.readFileSync(DATA_PATH, "utf8");
const rows = JSON.parse(rawText);

const sum = (list, key) => list.reduce((acc, r) => acc + Number(r[key]), 0);
const distinct = (list, key) => [...new Set(list.map((r) => r[key]))].sort();

/** KPI aggregates for any row subset, in the order the four cards appear. */
function aggregates(subset) {
  return {
    records: subset.length,
    issued: sum(subset, "Issued Qty"),
    stock: sum(subset, "Stock Qty"),
    materials: distinct(subset, "Material").length,
  };
}

/** Issued qty per month, Jan..Dec, for any row subset. */
function monthlyTotals(subset) {
  const totals = MONTHS.map(() => 0);
  for (const r of subset) {
    const i = MONTHS.indexOf(String(r.Month).slice(0, 3));
    if (i >= 0) totals[i] += Number(r["Issued Qty"]);
  }
  return totals;
}

/** The page's own filter semantics: plant equality, then free-text contains. */
function filterRows({ plant = "ALL", query = "" } = {}) {
  const q = query.trim().toLowerCase();
  return rows.filter((r) => {
    if (plant !== "ALL" && r.Plant !== plant) return false;
    if (!q) return true;
    return `${r.Material} ${r.Plant} ${r.Month}`.toLowerCase().includes(q);
  });
}

const plants = distinct(rows, "Plant");

/** A plant that genuinely narrows the set — picked from the data, not assumed. */
const narrowingPlant = plants.find((p) => filterRows({ plant: p }).length < rows.length);

/** A search term that genuinely narrows the set: a material on more than one row. */
const repeatedMaterial =
  distinct(rows, "Material").find((m) => rows.filter((r) => r.Material === m).length > 1) ||
  rows[0].Material;

// en-US grouping, matching the page's Number#toLocaleString("en-US").
const fmt = (n) => Number(n).toLocaleString("en-US");

module.exports = {
  DATA_PATH,
  COLUMNS,
  MONTHS,
  VALID_MONTHS,
  rawText,
  rows,
  plants,
  narrowingPlant,
  repeatedMaterial,
  aggregates,
  monthlyTotals,
  filterRows,
  fmt,
};
