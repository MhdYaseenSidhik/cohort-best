import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/scorecard`); await p.waitForSelector('h1'); await p.waitForTimeout(1200)
const bb = await p.locator('#month-from-month').boundingBox(); const clip = { x: bb.x-8, y: bb.y-8, width: bb.width+16, height: bb.height+16 }
await p.locator('#month-from-month').focus(); await p.keyboard.press('Shift+Tab')
const shots = []; const st = []
for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); st.push(await p.evaluate(() => document.activeElement.id + ' fv=' + document.activeElement.matches(':focus-visible'))); shots.push(await p.screenshot({ clip })) }
await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab')
const away = await p.screenshot({ clip })
const d = (a, c) => { let n = 0; for (let i = 0; i < Math.min(a.length, c.length); i++) if (a[i] !== c[i]) n++; return n }
console.log(st.join(' | ')); console.log('bytes differing from unfocused per stop:', shots.map((s) => d(away, s)))
await b.close()
