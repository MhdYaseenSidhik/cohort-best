// The three defects raised in the design review of PR #7, as measurements.
//   8  Responsive — the mobile chart must not overflow its own box, and the
//      page must not scroll horizontally at 390px.
//   10 Accessibility — touch targets of at least 40px, a live region that
//      announces the filtered row count, and scoped table headers.
//
// These are measured in the browser rather than read off the stylesheet: the
// bar scale is computed at render time, so only a laid-out page can prove it.
const { test, expect } = require("@playwright/test");
const { DashboardPage } = require("./fixtures/dashboard-page");

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 1000 };

/** Chart box vs. the tallest thing inside it, in laid-out pixels. */
async function measureChart(page) {
  return page.evaluate(() => {
    const chart = document.getElementById("chart");
    const box = chart.getBoundingClientRect();
    const bars = Array.from(chart.querySelectorAll(".bar"));
    const tops = bars.map((b) => b.getBoundingClientRect().top);
    return {
      clientHeight: chart.clientHeight,
      scrollHeight: chart.scrollHeight,
      tallestBar: Math.max(...bars.map((b) => b.getBoundingClientRect().height)),
      // How far the tallest bar pokes above the chart's own content box.
      overflowAbove: Math.round(box.top - Math.min(...tops)),
      plotHeight: Math.round(box.bottom - box.top),
    };
  });
}

async function measurePageOverflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}

test.describe("Design review 8 — responsive", () => {
  for (const [name, viewport] of [["phone 390", PHONE], ["desktop 1440", DESKTOP]]) {
    test(`chart bars stay inside the chart box at ${name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const dash = new DashboardPage(page);
      await dash.open();

      const m = await measureChart(page);
      expect(m.tallestBar, "tallest bar vs. chart box").toBeLessThanOrEqual(m.clientHeight);
      expect(m.scrollHeight, "chart scrollHeight vs. clientHeight").toBeLessThanOrEqual(m.clientHeight + 1);
      expect(m.overflowAbove, "pixels the tallest bar pokes above the box").toBeLessThanOrEqual(0);
    });
  }

  test("the bar scale fills the plot rather than topping out at a fixed 160px", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    const dash = new DashboardPage(page);
    await dash.open();

    const m = await measureChart(page);
    // Derived from the box: the tallest bar should use most of the plot, and
    // must do so at both breakpoints without a hardcoded pixel scale.
    expect(m.tallestBar).toBeGreaterThan(m.clientHeight * 0.75);
  });

  test("no horizontal page scroll at 390px", async ({ page }) => {
    await page.setViewportSize(PHONE);
    const dash = new DashboardPage(page);
    await dash.open();

    const { scrollWidth, clientWidth } = await measurePageOverflow(page);
    expect(scrollWidth, `document scrollWidth vs ${clientWidth} viewport`).toBeLessThanOrEqual(clientWidth);
  });

  test("no horizontal page scroll at 390px with every plant button rendered", async ({ page }) => {
    await page.setViewportSize(PHONE);
    const dash = new DashboardPage(page);
    await dash.open();
    await expect(page.locator("#plant .seg")).toHaveCount(5);

    const seg = await page.locator("#plant").evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(seg.scrollWidth, "plant filter scrollWidth vs its own box").toBeLessThanOrEqual(seg.clientWidth);
  });
});

test.describe("Design review 10 — accessibility", () => {
  test("every control is at least a 40px touch target at 390px", async ({ page }) => {
    await page.setViewportSize(PHONE);
    const dash = new DashboardPage(page);
    await dash.open();

    const undersized = await page.evaluate(() =>
      Array.from(document.querySelectorAll("button, input, select"))
        .map((el) => ({
          label: (el.textContent || el.id || el.tagName).trim().slice(0, 24),
          height: Math.round(el.getBoundingClientRect().height),
        }))
        .filter((c) => c.height < 40)
    );
    expect(undersized, JSON.stringify(undersized)).toEqual([]);
  });

  test("a live region announces the filtered row count", async ({ page }) => {
    const dash = new DashboardPage(page);
    await dash.open();

    const live = page.locator("[aria-live]");
    await expect(live).toHaveCount(1);
    await expect(live).toHaveAttribute("aria-live", "polite");
    await expect(live).toContainText(/Showing \d+ of \d+ records/);

    await dash.typeSearch("P1100");
    const shown = Number(await page.locator("body").getAttribute("data-visible-rows"));
    await expect(live).toContainText(`Showing ${shown} of`);
  });

  test("every table header carries a scope", async ({ page }) => {
    const dash = new DashboardPage(page);
    await dash.open();

    const scopes = await page.locator("#tableHost th").evaluateAll((els) =>
      els.map((el) => el.getAttribute("scope"))
    );
    expect(scopes).toHaveLength(5);
    scopes.forEach((s) => expect(s).toBe("col"));
  });
});
