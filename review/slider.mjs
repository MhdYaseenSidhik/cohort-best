import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
for (const [width, scheme] of [[390,'light'],[390,'dark'],[1440,'light'],[1440,'dark']]) {
  const p = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: width===390, isMobile: width===390 })).newPage()
  for (const s of ['consumption','forecast']) {
    await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${s}`); await p.waitForSelector('h1')
    await p.waitForFunction(() => !document.querySelector('[role=status]'), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(1200)
    const info = await p.evaluate(() => {
      const wrap = document.querySelector('[role=img][tabindex="0"]')
      const find = (el) => { const k = Object.keys(el).find((x) => x.startsWith('__reactFiber$')); let f = el[k]; while (f) { if (f.memoizedProps?.option?.dataZoom) return f.memoizedProps.option.dataZoom; f = f.return } }
      const dz = find(wrap.querySelector('canvas').parentElement.parentElement) || find(wrap)
      const sl = dz?.find((d) => d.type === 'slider')
      return sl ? { height: sl.height, handleSize: sl.handleSize } : null
    })
    // keyboard: focus, Home equals Reset-button state (both with ring present)
    const chart = p.locator('[role=img][tabindex="0"]').first(); await chart.scrollIntoViewIfNeeded()
    const png = async () => (await chart.screenshot()).toString('base64')
    await chart.focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab')
    const ref = await png()
    await p.keyboard.press('+'); await p.keyboard.press('+'); await p.waitForTimeout(400)
    const zoomed = await png()
    await p.keyboard.press('Home'); await p.waitForTimeout(500)
    const home = await png()
    console.log(width, scheme, s, 'slider', JSON.stringify(info), '| zoom differs', zoomed!==ref, '| Home == initial(focused)', home===ref)
  }
}
await b.close()
