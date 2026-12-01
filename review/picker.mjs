import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const zlib = require('zlib')
const b = await chromium.launch()
for (const scheme of ['light','dark']) {
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/scorecard`); await p.waitForSelector('h1'); await p.waitForTimeout(1200)
const loc = p.locator('#month-from-month'); const bb = await loc.boundingBox()
const clip = { x: bb.x-8, y: bb.y-8, width: bb.width+16, height: bb.height+16 }
const base = await p.screenshot({ clip, type: 'png' })
await loc.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab')
const stops = []
for (let i = 0; i < 3; i++) { stops.push(await p.screenshot({ clip, type: 'png' })); await p.keyboard.press('Tab') }
// compare decoded pixel diffs between stops and base via sandbox-free hash of ring margin: use page-level getComputedStyle too
const d = (a, c) => { let n = 0; for (let i = 0; i < Math.min(a.length, c.length); i++) if (a[i] !== c[i]) n++; return n }
console.log(scheme, 'png bytes differ vs unfocused (stop1,2,3):', stops.map((s) => d(base, s)), 'stop3 vs stop2 identical:', stops[1].equals(stops[2]))
}
await b.close()
