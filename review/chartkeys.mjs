import { createRequire } from 'node:module'
import crypto from 'node:crypto'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
for (const [width, scheme] of [[390,'light'],[390,'dark'],[1440,'light'],[1440,'dark']]) {
  const p = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: width===390, isMobile: width===390 })).newPage()
  for (const s of ['consumption','forecast']) {
    await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${s}`); await p.waitForSelector('h1')
    await p.waitForFunction(() => !document.querySelector('[role=status]'), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(1200)
    const chart = p.locator('[role=img][tabindex="0"]').first()
    await chart.scrollIntoViewIfNeeded()
    const shot = async () => crypto.createHash('md5').update(await chart.screenshot()).digest('hex').slice(0,8)
    const h0 = await shot()
    await chart.focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab')
    const ring = await chart.evaluate((e) => { const c = getComputedStyle(e); return c.outlineStyle + ' ' + c.outlineWidth })
    await p.keyboard.press('+'); await p.waitForTimeout(400); const h1 = await shot()
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); const h2 = await shot()
    await p.keyboard.press('Home'); await p.waitForTimeout(400); const h3 = await shot()
    const btns = await p.locator('[role=group][aria-label="Date range controls"] button').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return `${e.getAttribute('aria-label')} ${Math.round(r.width)}x${Math.round(r.height)}` }))
    // toolbar button works
    await p.locator('button[aria-label="Zoom in"]').first().click(); await p.waitForTimeout(400); const h4 = await shot()
    console.log(width, scheme, s, 'ring', ring, '| zoom changed', h0!==h1, 'pan changed', h1!==h2, 'home restores', h3===h0, 'btn zoom', h4!==h0, '|', btns.join(', '))
  }
}
await b.close()
