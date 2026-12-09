// Playwright config for the dashboard acceptance suite.
//
// The suite must exercise the dashboard exactly as the Preview serves it:
// static files over HTTP via `python3 -m http.server`, with dashboard_data.json
// fetched at runtime. So the web server here IS the command from the ticket.
const { defineConfig, devices } = require("@playwright/test");

const PORT = Number(process.env.DASHBOARD_PORT || 8731);

module.exports = defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/dashboard.html`,
    reuseExistingServer: true,
    timeout: 30_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
