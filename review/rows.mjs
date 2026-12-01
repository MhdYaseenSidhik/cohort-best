import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
for (const [w, scheme] of [[390,'light'],[390,'dark'],[1440,'light']]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, hasTouch: w===390, isMobile: w===390 })).newPage()
  await p.goto(`http://127.0.0.1:${process.argv[2]}/#/health`); await p.waitForSelector('h1'); await p.waitForTimeout(1500)
  const rows = () => p.evaluate(() => [...document.querySelectorAll('tbody tr[tabindex="0"]')].map((e) => Math.round(e.getBoundingClientRect().height)))
  const g = await rows()
  // keyboard: focus first drill row, ring, Enter drills down
  const first = p.locator('tbody tr[tabindex="0"]').first(); await first.focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab')
  const ring = await first.evaluate((e) => getComputedStyle(e).outlineWidth + ' ' + getComputedStyle(e).outlineStyle)
  const role = await first.evaluate((e) => e.getAttribute('role'))
  await p.keyboard.press('Enter'); await p.waitForTimeout(800)
  const m = await rows()
  // Space key
  const crumb = await p.evaluate(() => document.body.innerText.includes('Materials'))
  const first2 = p.locator('tbody tr[tabindex="0"]').first(); await first2.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(500)
  const afterSpace = await p.evaluate(() => location.hash + ' ' + [...document.querySelectorAll('h2,h3')].map(e=>e.textContent).slice(-3).join('|'))
  console.log(w, scheme, 'group rows h:', [...new Set(g)], '| ring', ring, '| role', role, '| after Enter: material rows h:', [...new Set(m)].slice(0,4), '| Space result:', afterSpace.slice(0,120))
}
await b.close()
