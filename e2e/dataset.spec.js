// AC group 1 — the sample dataset contract.
// "dashboard_data.json has exactly 20 rows with columns Material, Plant,
//  Month, Issued Qty, Stock Qty and months within Jan-Dec 2025."
const { test, expect } = require("@playwright/test");
const { rows, COLUMNS, VALID_MONTHS, MONTHS } = require("./fixtures/dataset");

test.describe("AC1 dashboard_data.json contract", () => {
  test("is a JSON array of exactly 20 records", async () => {
    expect(Array.isArray(rows)).toBe(true);
    expect(rows).toHaveLength(20);
  });

  test("every record carries exactly the five agreed columns, in order", async () => {
    rows.forEach((row, i) => {
      expect(Object.keys(row), `row ${i}`).toEqual(COLUMNS);
    });
  });

  test("every Month is inside Jan-Dec 2025", async () => {
    rows.forEach((row, i) => {
      expect(VALID_MONTHS, `row ${i} Month=${row.Month}`).toContain(row.Month);
    });
  });

  test("all twelve months of 2025 are represented", async () => {
    const covered = new Set(rows.map((r) => r.Month));
    expect([...covered].sort()).toHaveLength(12);
    MONTHS.forEach((m) => expect(covered).toContain(`${m} 2025`));
  });

  test("quantities are non-negative integers and Material/Plant are non-empty", async () => {
    rows.forEach((row, i) => {
      for (const key of ["Issued Qty", "Stock Qty"]) {
        expect(Number.isInteger(row[key]), `row ${i} ${key}=${row[key]}`).toBe(true);
        expect(row[key]).toBeGreaterThanOrEqual(0);
      }
      expect(String(row.Material).trim().length, `row ${i} Material`).toBeGreaterThan(0);
      expect(String(row.Plant).trim().length, `row ${i} Plant`).toBeGreaterThan(0);
    });
  });
});
