import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
for (const scheme of ['light','dark']) {
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/scorecard`)
await p.waitForSelector('h1'); await p.waitForTimeout(1200)
await p.focus('#month-from-month'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab')
for (let i=0;i<2;i++) await p.keyboard.press('Tab')
const box = await p.locator('#month-from-month').boundingBox()
await p.screenshot({ path: `review/focus-month-picker-${scheme}.png`, clip: { x: box.x-10, y: box.y-10, width: box.width+20, height: box.height+20 } })
}
await b.close()
