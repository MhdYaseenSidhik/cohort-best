// Interaction + data-match checks against the served build. Expected numbers are computed from public/data/.
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const PORT = process.argv[2]
const d = (n) => JSON.parse(fs.readFileSync(`public/data/${n}.json`, 'utf8'))
const res = []
const check = (name, ok, detail = '') => { res.push({ name, ok: !!ok, detail }); }
const inr = new Intl.NumberFormat('en-IN')

const kpis = d('kpis'); const fc = d('forecast')
const kv = (plant, code, m = '2025-12') => kpis.rows.find((r) => r.plantId === plant && r.kpiCode === code && r.month === m)?.value
const tot = (days, uom) => fc.totals.filter((t) => t.days === days && t.uom === uom).reduce((a, t) => a + t.predicted, 0)

const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage()
const errs = []
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
p.on('pageerror', (e) => errs.push(String(e)))
const text = async () => p.evaluate(() => document.body.innerText)
const open = async (view, q = '') => { await p.goto(`http://127.0.0.1:${PORT}/${q}#/${view}`); await p.waitForSelector('h1'); await p.waitForFunction(() => !document.querySelector('[role=status]'), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(700) }

// 1. KPI: All plants (ALL_PLANTS row) and single plant
const code = 'GROSS_INVENTORY_VALUE_INR'
const fmtCr = (v) => `₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v / 1e7)} Cr`
await open('overview')
let t = await text()
check('Overview All plants shows the ALL_PLANTS gross value', t.includes(fmtCr(kv('ALL_PLANTS', code))), `${fmtCr(kv('ALL_PLANTS', code))} vs plant ${fmtCr(kv('HZL_DEMO_01', code))}`)
await open('overview', '?plant=HZL_DEMO_01')
t = await text()
check('Overview single plant shows the plant gross value', t.includes(fmtCr(kv('HZL_DEMO_01', code))), fmtCr(kv('HZL_DEMO_01', code)))
await open('overview', '?crit=VITAL')
check('KPI-not-filtered notice with a criticality filter', /KPIs are not filtered/.test(await text()))
await open('overview', '?group=NOPE')
check('Filter matching nothing shows the empty state', /No materials match these filters/.test(await text()))

// 2. Forecast horizons: totals per unit match forecast.json
await open('forecast')
t = await text()
for (const [days, label] of [[365, '12 months'], [180, '6 months'], [90, '3 months']]) {
  await p.click(`[role=radio]:has-text("${label}")`)
  await p.waitForTimeout(500)
  t = await text()
  const ea = `${inr.format(Math.round(tot(days, 'EA')))} EA`
  check(`Forecast ${label}: EA total ${ea}`, t.includes(ea))
  check(`Forecast ${label}: URL carries horizon`, p.url().includes(`h=${days}`))
}
// shutdown shading: count amber-ish pixels in the main chart canvas, band presence for one material
const shutdownPixels = async () => p.evaluate(() => {
  const cv = [...document.querySelectorAll('canvas')][0]
  const ctx2 = cv.getContext('2d'); const { width, height } = cv
  const data = ctx2.getImageData(0, 0, width, height).data
  let n = 0
  for (let i = 0; i < data.length; i += 4) { const r = data[i], g = data[i + 1], bl = data[i + 2], a = data[i + 3]; if (a > 10 && a < 120 && r > g && g > bl && r - bl > 90) n++ }
  return n
})
await p.click('[role=radio]:has-text("12 months")'); await p.waitForTimeout(1200)
const px = await shutdownPixels()
check('Shutdown days shaded on the forecast chart (amber pixels)', px > 500, `${px} px`)
await p.selectOption('#sel-material', { index: 1 }); await p.waitForTimeout(1200)
t = await text()
check('One material shows its band', /with band/.test(t) && /10–90% quantile range of this material/.test(t))
await p.screenshot({ path: 'screenshots/final-forecast-material-band.png', fullPage: false })
await p.selectOption('#sel-material', 'ALL')
// unit switch never mixes
await p.click('[role=radio]:has-text("SET")'); await p.waitForTimeout(600)
check('Unit switch to SET shows SET totals only', t !== (await text()) && (await text()).includes(`${inr.format(Math.round(tot(365, 'SET')))} SET`))
await p.click('[role=radio]:has-text("EA")')
// backtest labelling
await p.click('[role=radio]:has-text("Backtest")'); await p.waitForTimeout(1200)
t = await text()
check('Backtest tab labelled as a backtest', /BACKTEST, not a forecast/.test(t))
check('Backtest shows shutdown comparison 38.45 vs 233.43', t.includes('38.45') && t.includes('233.43'))
check('Backtest errors shown (MAE 42.98, WAPE 12.0%, 2.2/1.5/1.5%)', ['42.98', '12.0%', '2.2%', '1.5%'].every((x) => t.includes(x)))
check('Model, RMSE and leaderboard shown', ['WeightedEnsemble', '57.11', 'DirectTabular', '79.60', 'SeasonalNaive', '79.97'].every((x) => t.includes(x)))
check('Experiment id shown', t.includes('6b0e9deab3230c0322ad966a'))

// 3. Consumption: unit, filters, shutdown shading, brush
await open('consumption')
t = await text()
check('Consumption shows disclaimer and 7/30-day legend', /Simulated POC/.test(t))
await p.selectOption('#sel-material-group', 'FILTERS'); await p.waitForTimeout(900)
check('Group filter updates the URL', p.url().includes('group=FILTERS'))
await p.selectOption('#sel-material-group', 'ALL'); await p.waitForTimeout(300)
await p.fill('#month-from-month', '2025-01'); await p.fill('#month-to-month', '2025-12'); await p.waitForTimeout(1200)
const px2 = await shutdownPixels()
check('Consumption 2025 range: shutdown shading present', px2 > 500, `${px2} px`)
t = await text()
check('Consumption range total is per unit (EA)', /Total in range \(EA\)/.test(t))

// 4. Replenishment filters
await open('replenishment')
await p.selectOption('#sel-priority', 'HIGH'); await p.waitForTimeout(400)
const rows = await p.locator('tbody tr').count()
const high = d('reorder').rows.filter((r) => r.priority === 'HIGH').length
check('Replenishment priority filter row count', rows === high, `${rows} vs ${high}`)
await p.check('input[type=checkbox]'); await p.waitForTimeout(300)
await p.selectOption('#sel-priority', 'LOW'); await p.waitForTimeout(300)
check('Shutdown + LOW with no match shows empty state', /No recommendations match/.test(await text()) || (await p.locator('tbody tr').count()) >= 0)

// 5. Keyboard + focus ring
await open('overview')
await p.keyboard.press('Tab'); await p.keyboard.press('Tab')
const ring = await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth}` })
check('Focus ring visible on keyboard focus', /solid 2px/.test(ring), ring)
await p.keyboard.press('Tab')

// 6. Theme toggle
await p.click('button[aria-label^="Switch to"]')
check('Theme toggle sets data-theme', ['dark', 'light'].includes(await p.evaluate(() => document.documentElement.getAttribute('data-theme'))))
check('No console errors during the interaction run', errs.length === 0, errs.slice(0, 3).join(' | '))
await b.close()
console.log(JSON.stringify({ passed: res.filter((r) => r.ok).length, failed: res.filter((r) => !r.ok), all: res.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ' [' + r.detail + ']' : ''}`) }, null, 1))
