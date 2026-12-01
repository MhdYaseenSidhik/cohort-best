import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
for (const [w, s] of [[390,'consumption'],[1440,'consumption'],[390,'forecast']]) {
const p = await (await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w===390, isMobile: w===390 })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${s}`); await p.waitForSelector('h1')
await p.waitForFunction(() => !document.querySelector('[role=status]'), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(1500)
const chart = p.locator('[role=img][tabindex="0"]').first(); await chart.scrollIntoViewIfNeeded()
const rng = () => p.evaluate(() => { const el = document.querySelector('[role=img][tabindex="0"]'); const k = Object.keys(el.firstElementChild).find(x=>x.startsWith('__reactFiber$')); let f = el.firstElementChild[k]; while (f && !(f.stateNode && f.stateNode.getEchartsInstance)) f = f.return; const z = f.stateNode.getEchartsInstance().getOption().dataZoom; return z.map(d => `${d.type}:${(+d.start).toFixed(1)}-${(+d.end).toFixed(1)}`).join(' ') })
const r0 = await rng()
await chart.focus(); await p.keyboard.press('+'); await p.waitForTimeout(400); const r1 = await rng()
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); const r2 = await rng()
await p.keyboard.press('Home'); await p.waitForTimeout(500); const r3 = await rng()
console.log(w, s, '\n  initial', r0, '\n  after +', r1, '\n  after →', r2, '\n  after Home', r3)
}
await b.close()
