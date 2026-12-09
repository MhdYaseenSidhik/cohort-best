// AC groups 4-7 — what the rendered dashboard must show and do.
//   4 KPI cards reconcile to the JSON aggregates
//   the bar chart emits all 12 months in calendar order and sums to total issued
//   the Plant filter and the search box each narrow the table and re-render
//     the KPIs and the chart
//   clearing restores the full set
const { test, expect } = require("@playwright/test");
const data = require("./fixtures/dataset");
const { DashboardPage } = require("./fixtures/dashboard-page");

const { rows, plants, narrowingPlant, repeatedMaterial, aggregates, monthlyTotals, filterRows, MONTHS, fmt } = data;

let dash;

test.beforeEach(async ({ page }) => {
  dash = new DashboardPage(page);
  await dash.open();
});

test.describe("AC4 KPI cards", () => {
  test("there are exactly four KPI cards, each labelled and valued", async () => {
    await expect(dash.kpis).toHaveCount(4);
    const labels = await dash.kpis
      .locator(".kpi-label")
      .evaluateAll((els) => els.map((el) => el.textContent.trim()));
    expect(labels).toEqual(["Records", "Total issued", "Closing stock", "Materials"]);
    for (const text of await dash.kpis.locator(".kpi-value").allInnerTexts()) {
      expect(text.trim()).toMatch(/^[\d,]+$/);
    }
  });

  test("all four reconcile to the aggregates of dashboard_data.json", async () => {
    const expected = aggregates(rows);
    expect(await dash.readKpis()).toEqual({
      Records: expected.records,
      "Total issued": expected.issued,
      "Closing stock": expected.stock,
      Materials: expected.materials,
    });
  });
});

test.describe("AC5 bar chart by month", () => {
  test("emits exactly 12 bars labelled Jan..Dec in calendar order", async () => {
    await expect(dash.bars).toHaveCount(12);
    expect(await dash.readChartAxis()).toEqual(MONTHS);
    expect((await dash.chart.getAttribute("data-order")).split(",")).toEqual(MONTHS);
  });

  test("per-month totals match the JSON and sum to total issued", async () => {
    const expected = monthlyTotals(rows);
    expect(await dash.readChartTotals()).toEqual(expected);

    const total = expected.reduce((a, b) => a + b, 0);
    expect(total).toBe(aggregates(rows).issued);
    await expect(dash.chartTotal).toHaveText(`${fmt(total)} units issued`);
  });

  test("every bar is drawn, including months with no issues", async () => {
    const heights = await dash.bars.locator(".bar").evaluateAll((els) =>
      els.map((el) => parseFloat(el.style.height))
    );
    expect(heights).toHaveLength(12);
    heights.forEach((h, i) => expect(h, `bar ${MONTHS[i]}`).toBeGreaterThan(0));
  });
});

test.describe("AC6 Plant filter", () => {
  test("offers All plants plus every distinct plant in the data", async () => {
    const buttons = await dash.page.locator("#plant .seg").evaluateAll((els) =>
      els.map((el) => el.dataset.plant)
    );
    expect(buttons).toEqual(["ALL", ...plants]);
    await expect(dash.plantButton("ALL")).toHaveAttribute("aria-pressed", "true");
  });

  test("selecting a plant narrows the table and re-renders KPIs and chart", async () => {
    const expected = filterRows({ plant: narrowingPlant });
    expect(expected.length, "fixture must actually narrow").toBeLessThan(rows.length);
    expect(expected.length).toBeGreaterThan(0);

    await dash.selectPlant(narrowingPlant);

    await expect(dash.plantButton(narrowingPlant)).toHaveAttribute("aria-pressed", "true");
    await expect(dash.plantButton("ALL")).toHaveAttribute("aria-pressed", "false");
    const table = await dash.readTable();
    expect(table.every((r) => r.Plant === narrowingPlant)).toBe(true);
    await dash.expectViewMatches(expected, data);
  });

  test("each plant in turn reconciles the whole view", async () => {
    for (const plant of plants) {
      await dash.selectPlant(plant);
      await dash.expectViewMatches(filterRows({ plant }), data);
    }
  });
});

test.describe("AC6 search box", () => {
  test("a material code narrows the table and re-renders KPIs and chart", async () => {
    const expected = filterRows({ query: repeatedMaterial });
    expect(expected.length).toBeGreaterThan(1);
    expect(expected.length).toBeLessThan(rows.length);

    await dash.typeSearch(repeatedMaterial);

    const table = await dash.readTable();
    expect(table.every((r) => r.Material === repeatedMaterial)).toBe(true);
    await dash.expectViewMatches(expected, data);
  });

  test("search is case-insensitive and matches month text too", async () => {
    const term = "mar 2025";
    const expected = filterRows({ query: term });
    expect(expected.length).toBeGreaterThan(0);

    await dash.typeSearch(term.toUpperCase());
    await dash.expectViewMatches(expected, data);
  });

  test("plant filter and search compose", async () => {
    const plant = narrowingPlant;
    const query = filterRows({ plant })[0].Material;
    const expected = filterRows({ plant, query });
    expect(expected.length).toBeGreaterThan(0);

    await dash.selectPlant(plant);
    await dash.typeSearch(query);

    await dash.expectViewMatches(expected, data);
  });

  test("a term that matches nothing shows the designed empty state, not a broken table", async () => {
    await dash.typeSearch("ZZZ-NO-SUCH-MATERIAL");

    await expect(dash.rows).toHaveCount(0);
    await expect(dash.emptyState).toBeVisible();
    await expect(dash.emptyState).toContainText("No movement matches these filters");
    const kpis = await dash.readKpis();
    expect(kpis).toEqual({ Records: 0, "Total issued": 0, "Closing stock": 0, Materials: 0 });
    expect(await dash.readChartTotals()).toEqual(new Array(12).fill(0));
  });
});

test.describe("AC7 clearing restores the full set", () => {
  test("Clear filters resets plant, search, table, KPIs and chart", async () => {
    await dash.selectPlant(narrowingPlant);
    await dash.typeSearch("ZZZ-NO-SUCH-MATERIAL");
    await expect(dash.rows).toHaveCount(0);

    await dash.clearFilters();

    await expect(dash.search).toHaveValue("");
    await expect(dash.plantButton("ALL")).toHaveAttribute("aria-pressed", "true");
    await dash.expectViewMatches(rows, data);
  });

  test("emptying the search box alone restores the full set", async () => {
    await dash.typeSearch(repeatedMaterial);
    expect((await dash.readTable()).length).toBeLessThan(rows.length);

    await dash.typeSearch("");

    await dash.expectViewMatches(rows, data);
  });

  test("re-selecting All plants restores the full set", async () => {
    await dash.selectPlant(narrowingPlant);
    await dash.selectPlant("ALL");
    await dash.expectViewMatches(rows, data);
  });
});
