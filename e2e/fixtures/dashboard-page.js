// Page object for dashboard.html — one place that knows how to read the KPI
// cards, the bar chart and the table off the rendered page, so the specs read
// as acceptance criteria rather than as selector soup.
const { expect } = require("@playwright/test");
const { MONTHS, fmt } = require("./dataset");

const PAGE = "/dashboard.html";

class DashboardPage {
  constructor(page) {
    this.page = page;
    this.kpis = page.locator("#kpis .kpi");
    this.chart = page.locator("#chart");
    this.chartTotal = page.locator("#chartTotal");
    this.bars = page.locator("#chart .bar-col");
    this.axis = page.locator("#chartAxis span");
    this.rows = page.locator("#tableHost tbody tr");
    this.search = page.locator("#search");
    this.reset = page.locator("#resetBtn");
    this.rowCount = page.locator("#rowCount");
    this.footnote = page.locator("#footnote");
    this.errorBox = page.locator("#tableHost .error-box");
    this.emptyState = page.locator("#tableHost .state");
  }

  /** Load the page and wait for the runtime fetch to have been applied. */
  async open() {
    const response = await this.page.goto(PAGE);
    await expect(this.page.locator("body")).toHaveAttribute("data-load-state", "ready");
    return response;
  }

  plantButton(plant) {
    return this.page.locator(`#plant .seg[data-plant="${plant}"]`);
  }

  async selectPlant(plant) {
    await this.plantButton(plant).click();
  }

  async typeSearch(term) {
    await this.search.fill(term);
  }

  async clearFilters() {
    await this.reset.click();
  }

  /**
   * The four KPI cards as rendered: label -> numeric value parsed from text.
   * Labels are read with textContent, not innerText: the cards carry
   * `text-transform: uppercase`, which innerText applies and textContent does
   * not, so innerText would compare against the painted casing rather than the
   * authored one.
   */
  async readKpis() {
    const cards = await this.kpis.all();
    const out = {};
    for (const card of cards) {
      const label = (await card.locator(".kpi-label").textContent()).trim();
      const text = (await card.locator(".kpi-value").textContent()).trim();
      out[label] = Number(text.replace(/,/g, ""));
    }
    return out;
  }

  /** Monthly totals the chart actually emitted, Jan..Dec. */
  async readChartTotals() {
    const attr = await this.chart.getAttribute("data-totals");
    return attr.split(",").map(Number);
  }

  async readChartAxis() {
    return (await this.axis.allInnerTexts()).map((s) => s.trim());
  }

  /** Table body as objects, in rendered order. */
  async readTable() {
    if ((await this.rows.count()) === 0) return [];
    return this.rows.evaluateAll((trs) =>
      trs.map((tr) => {
        const c = [...tr.querySelectorAll("td")].map((td) => td.innerText.trim());
        return {
          Material: c[0],
          Plant: c[1],
          Month: c[2],
          "Issued Qty": Number(c[3].replace(/,/g, "")),
          "Stock Qty": Number(c[4].replace(/,/g, "")),
        };
      })
    );
  }

  /**
   * Assert the whole view — KPI cards, chart and table — reconciles with the
   * expected row subset. This is the check that "the filter re-renders KPIs
   * and chart", applied after every interaction.
   */
  async expectViewMatches(expectedRows, { aggregates, monthlyTotals }) {
    const agg = aggregates(expectedRows);
    const kpis = await this.readKpis();
    expect(kpis).toEqual({
      Records: agg.records,
      "Total issued": agg.issued,
      "Closing stock": agg.stock,
      Materials: agg.materials,
    });

    const totals = await this.readChartTotals();
    expect(totals).toEqual(monthlyTotals(expectedRows));
    expect(totals.reduce((a, b) => a + b, 0)).toBe(agg.issued);
    expect(await this.readChartAxis()).toEqual(MONTHS);

    const table = await this.readTable();
    expect(table).toHaveLength(agg.records);
    expect(table.reduce((s, r) => s + r["Issued Qty"], 0)).toBe(agg.issued);

    await expect(this.rowCount).toContainText(`Showing ${agg.records} of`);
    if (agg.records > 0) {
      await expect(this.kpis.first().locator(".kpi-value")).toHaveText(fmt(agg.records));
    }
  }
}

module.exports = { DashboardPage, PAGE };
