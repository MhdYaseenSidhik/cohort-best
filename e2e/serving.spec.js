// AC group 2 — the page is served, and its data arrives at runtime.
// "the served page returns 200; dashboard_data.json is fetched at runtime
//  (not inlined)."
const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");
const { rows, rawText } = require("./fixtures/dataset");
const { DashboardPage, PAGE } = require("./fixtures/dashboard-page");

const HTML = fs.readFileSync(path.join(__dirname, "..", "dashboard.html"), "utf8");

test.describe("AC2 served over HTTP", () => {
  test("dashboard.html returns 200 and renders without console or page errors", async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    const failed = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("requestfailed", (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));

    const dash = new DashboardPage(page);
    const response = await dash.open();

    expect(response.status()).toBe(200);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failed).toEqual([]);
    await expect(page).toHaveTitle(/Stores Dashboard/i);
  });

  test("index.html also returns 200 and points at the dashboard", async ({ request }) => {
    const res = await request.get("/index.html");
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain("dashboard.html");
  });

  test("dashboard_data.json is served as a 200 with the 20 records on disk", async ({ request }) => {
    const res = await request.get("/dashboard_data.json");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveLength(20);
    expect(body).toEqual(rows);
  });
});

test.describe("AC3 data is fetched at runtime, not inlined", () => {
  test("dashboard.html source contains no record values from the dataset", async () => {
    // If the data were inlined, the first material/plant/month would appear in
    // the markup. They must not: the page may only reference the file name.
    expect(HTML).toContain("dashboard_data.json");
    for (const row of rows) {
      expect(HTML, `inlined Material ${row.Material}`).not.toContain(row.Material);
    }
    // And not as a pasted JSON blob either.
    expect(HTML).not.toContain(rawText.trim().slice(0, 60));
  });

  test("the browser issues a real network request for dashboard_data.json", async ({ page }) => {
    const dataRequests = [];
    page.on("response", (r) => {
      if (r.url().endsWith("/dashboard_data.json")) dataRequests.push(r.status());
    });

    const dash = new DashboardPage(page);
    await dash.open();

    expect(dataRequests, "exactly one runtime fetch of the JSON").toEqual([200]);
    await expect(page.locator("body")).toHaveAttribute("data-fetch-status", "200");
    await expect(page.locator("body")).toHaveAttribute("data-record-count", "20");
    await expect(dash.footnote).toContainText("dashboard_data.json");
  });

  test("the page renders whatever the served JSON says, not a baked-in copy", async ({ page }) => {
    // Serve a two-row substitute: a page with inlined data would ignore it.
    const substitute = [
      { Material: "TEST-00001", Plant: "PZZZ", Month: "Mar 2025", "Issued Qty": 7, "Stock Qty": 11 },
      { Material: "TEST-00002", Plant: "PZZZ", Month: "Aug 2025", "Issued Qty": 3, "Stock Qty": 5 },
    ];
    await page.route("**/dashboard_data.json", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(substitute) })
    );

    const dash = new DashboardPage(page);
    await dash.open();

    await expect(page.locator("body")).toHaveAttribute("data-record-count", "2");
    const kpis = await dash.readKpis();
    expect(kpis.Records).toBe(2);
    expect(kpis["Total issued"]).toBe(10);
    expect(kpis["Closing stock"]).toBe(16);
    const totals = await dash.readChartTotals();
    expect(totals).toEqual([0, 0, 7, 0, 0, 0, 0, 3, 0, 0, 0, 0]);
  });
});

test.describe("AC8 fetch-failure error state", () => {
  test("a 500 on the JSON renders the error state, not a blank page", async ({ page }) => {
    await page.route("**/dashboard_data.json", (route) =>
      route.fulfill({ status: 500, contentType: "text/plain", body: "boom" })
    );

    await page.goto(PAGE);
    const dash = new DashboardPage(page);

    await expect(page.locator("body")).toHaveAttribute("data-load-state", "error");
    await expect(dash.errorBox).toBeVisible();
    await expect(dash.errorBox).toContainText("Could not load dashboard_data.json");
    await expect(dash.errorBox).toContainText("HTTP 500");
    await expect(dash.footnote).toHaveText("Data fetch failed.");
    await expect(dash.rows).toHaveCount(0);
  });

  test("an aborted request renders the error state", async ({ page }) => {
    await page.route("**/dashboard_data.json", (route) => route.abort("failed"));

    await page.goto(PAGE);
    const dash = new DashboardPage(page);

    await expect(page.locator("body")).toHaveAttribute("data-load-state", "error");
    await expect(dash.errorBox).toBeVisible();
    await expect(dash.errorBox).toContainText("python3 -m http.server");
  });

  test("malformed JSON renders the error state", async ({ page }) => {
    await page.route("**/dashboard_data.json", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "{ not json" })
    );

    await page.goto(PAGE);
    const dash = new DashboardPage(page);

    await expect(page.locator("body")).toHaveAttribute("data-load-state", "error");
    await expect(dash.errorBox).toBeVisible();
  });
});
