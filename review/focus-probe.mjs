import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const PORT = process.argv[2]
const b = await chromium.launch()
for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [390, 'light']]) {
  const p = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme })).newPage()
  await p.goto(`http://127.0.0.1:${PORT}/#/scorecard`)
  await p.waitForSelector('h1'); await p.waitForTimeout(1200)
  await p.focus('#month-from-month')
  // shift focus away and back by keyboard so :focus-visible applies
  await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab')
  const log = []
  for (let i = 0; i < 4; i++) {
    log.push(await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { id: e.id, fv: e.matches(':focus-visible'), ow: c.outlineWidth, os: c.outlineStyle, oc: c.outlineColor, bs: c.boxShadow.slice(0, 40) } }))
    await p.keyboard.press('Tab')
  }
  console.log(width, scheme, JSON.stringify(log))
  await p.focus('#month-from-month'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab')
  await p.screenshot({ path: `review/focus-month-${width}-${scheme}.png`, clip: { x: 0, y: 0, width, height: 420 } })
}
await b.close()
