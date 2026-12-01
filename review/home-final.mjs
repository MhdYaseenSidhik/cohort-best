import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
const h = (buf) => createHash('md5').update(buf).digest('hex').slice(0, 8)
for (const [w, path] of [[1440,'consumption'],[390,'consumption'],[1440,'forecast']]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' })).newPage()
  await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${path}`); await p.waitForSelector('[role=img][tabindex="0"]'); await p.waitForTimeout(2500)
  const chart = p.locator('[role=img][tabindex="0"]').first()
  const shot = async () => { await p.waitForTimeout(700); return h(await chart.screenshot({ animations: 'disabled' })) }
  await chart.focus()
  const initial = await shot()
  await p.keyboard.press('+'); await p.keyboard.press('+')
  const zoomed = await shot()
  await p.keyboard.press('Home')
  const afterHome = await shot()
  await p.keyboard.press('+'); await p.keyboard.press('+')
  const zoomed2 = await shot()
  await p.locator('[aria-label="Date range controls"] button').last().click()
  const afterBtn = await shot()
  console.log(w, path, JSON.stringify({ initial, zoomed, afterHome, homeRestores: afterHome === initial, zoomed2, afterBtn, buttonRestores: afterBtn === initial }))
}
await b.close()
