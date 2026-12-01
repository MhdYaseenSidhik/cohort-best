import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const port = process.argv[2]
const b = await chromium.launch()
const out = []
for (const [w, scheme] of [[390, 'light'], [390, 'dark'], [1440, 'light'], [1440, 'dark']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, hasTouch: w === 390, isMobile: w === 390 })
  const p = await ctx.newPage()
  const errs = []
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
  p.on('pageerror', (e) => errs.push(String(e)))
  const state = () => p.evaluate(() => ({
    crumbs: (document.querySelector('nav[aria-label*="readcrumb" i]')?.innerText || '').replace(/\s+/g,' ').trim() + ' | first=' + (document.querySelector('button.row-button')?.getAttribute('aria-label') || '').slice(0, 50),
    rows: [...document.querySelectorAll('tbody tr:has(button.row-button)')].map((e) => Math.round(e.getBoundingClientRect().height)),
    btns: document.querySelectorAll('tbody tr td:first-child button.row-button').length,
    trTabindex: document.querySelectorAll('tbody tr[tabindex]').length,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }))
  // Health drill-down
  await p.goto(`http://127.0.0.1:${port}/#/health`); await p.waitForSelector('h1'); await p.waitForSelector('button.row-button'); await p.waitForTimeout(800)
  const s0 = await state()
  const first = p.locator('button.row-button').first()
  const name = await first.getAttribute('aria-label')
  await first.focus()
  const ring = await first.evaluate((e) => getComputedStyle(e).outlineWidth + ' ' + getComputedStyle(e).outlineStyle)
  await p.keyboard.press('Space'); await p.waitForTimeout(600)
  const s1 = await state()
  await p.locator('button.row-button').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600)
  const s2 = await state()
  await p.screenshot({ path: `review/rowfix-health-${w}-${scheme}.png` })
  // Scorecard rows
  await p.goto(`http://127.0.0.1:${port}/#/scorecard`); await p.waitForSelector('h1'); await p.waitForSelector('button.row-button'); await p.waitForTimeout(800)
  const sc = await state()
  await p.screenshot({ path: `review/rowfix-scorecard-${w}-${scheme}.png` })
  out.push({ w, scheme, groupRows: [...new Set(s0.rows)], btns: s0.btns, trTabindex: s0.trTabindex, name, ring, afterSpace: s1.crumbs, afterEnter: s2.crumbs, materialRowsMin: Math.min(...s1.rows), materialBtns: s1.btns, scoreRowsMin: Math.min(...sc.rows), overflow: [s0.overflow, s1.overflow, s2.overflow, sc.overflow], errs })
  await ctx.close()
}
console.log(JSON.stringify(out, null, 1))
await b.close()
