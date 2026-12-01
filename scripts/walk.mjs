// Walks every screen at 1440 and 390, light and dark; reports overflow, console errors, charts and states.
import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')

const PORT = process.argv[2]
const SCREENS = ['overview', 'scorecard', 'health', 'replenishment', 'consumption', 'forecast', 'plan']
const out = []
const browser = await chromium.launch()
for (const width of [1440, 390]) {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme })
    const page = await ctx.newPage()
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('requestfailed', (r) => errors.push('requestfailed ' + r.url()))
    for (const s of SCREENS) {
      await page.goto(`http://127.0.0.1:${PORT}/#/${s}`)
      await page.waitForSelector('h1', { timeout: 20000 })
      await page.waitForFunction(() => !document.querySelector('[role=status]'), null, { timeout: 30000 }).catch(() => {})
      await page.waitForTimeout(600)
      const r = await page.evaluate(() => {
        const de = document.documentElement
        const canvases = document.querySelectorAll('canvas').length
        const disclaimer = /Simulated POC/.test(document.body.innerText)
        const asOf = /As of 31 Dec 2025|Data as of 31 Dec 2025/.test(document.body.innerText)
        const theme = de.getAttribute('data-theme')
        const bg = getComputedStyle(document.body).backgroundColor
        const selects = [...document.querySelectorAll('select')].every((x) => getComputedStyle(x).appearance === 'none')
        const small = [...document.querySelectorAll('button,a,select,input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height < 32 && getComputedStyle(e).visibility !== 'hidden' && e.type !== 'checkbox' }).length
        return { scrollW: de.scrollWidth, clientW: de.clientWidth, canvases, disclaimer, asOf, theme, bg, selects, small, h1: document.querySelector('h1')?.textContent }
      })
      out.push({ width, scheme, screen: s, overflow: r.scrollW > r.clientW + 1, ...r, errors: [...errors] })
      if (width === 1440 || s === 'forecast') await page.screenshot({ path: `screenshots/${s}-${width}-${scheme}.png`, fullPage: true })
      errors.length = 0
    }
    await ctx.close()
  }
}
await browser.close()
const bad = out.filter((o) => o.overflow || o.errors.length || !o.disclaimer || !o.asOf)
console.log(JSON.stringify({ checked: out.length, problems: bad.length, bad, sample: out.filter((o) => o.screen === 'forecast') }, null, 1))
