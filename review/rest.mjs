import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch()
const res = []
for (const width of [1440, 390]) for (const scheme of ['light','dark']) {
  const p = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme })).newPage()
  for (const s of ['overview','scorecard','health','replenishment','consumption','forecast','plan']) {
    await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${s}`); await p.waitForSelector('h1')
    await p.waitForFunction(() => !document.querySelector('[role=status]'), null, {timeout:30000}).catch(()=>{}); await p.waitForTimeout(700)
    res.push({ width, scheme, s, ...(await p.evaluate(() => {
      const ctl = [...document.querySelectorAll('input:not([type=hidden]),select,textarea,button')]
      const name = (e) => (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.title || '').trim()
      return {
        unnamed: ctl.filter((e) => !name(e)).length,
        h1: document.querySelectorAll('h1').length,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        nativeCtl: [...document.querySelectorAll('select')].filter((e) => getComputedStyle(e).appearance !== 'none').length,
        serif: /Times/.test(getComputedStyle(document.body).fontFamily),
        landmarks: ['main','nav','header'].every((t) => document.querySelector(t)),
        placeholder: /lorem|TODO|TBD|undefined|NaN/i.test(document.body.innerText),
        disclaimer: /Simulated POC/.test(document.body.innerText),
        backtestLabel: !document.body.innerText.includes('Backtest') || /backtest/i.test(document.body.innerText),
      }
    })) })
  }
}
const bad = res.filter((r) => r.unnamed || r.h1 !== 1 || r.overflow || r.nativeCtl || r.serif || !r.landmarks || r.placeholder || !r.disclaimer)
console.log('views', res.length, 'problems', bad.length, JSON.stringify(bad.slice(0, 4)))
// month picker indicator + reduced motion
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/scorecard`); await p.waitForSelector('h1'); await p.waitForTimeout(1000)
console.log('reduced motion: transition on a button =', await p.evaluate(() => getComputedStyle(document.querySelector('button')).transitionDuration), '| animation on skeleton/body =', await p.evaluate(() => getComputedStyle(document.body).animationDuration))
await p.locator('#month-from-month').focus(); await p.keyboard.press('Shift+Tab')
const stops = []
for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); stops.push(await p.evaluate(() => { const e = document.activeElement; const ind = getComputedStyle(e, '::-webkit-calendar-picker-indicator'); return e.id + ' ow=' + getComputedStyle(e).outlineWidth + ' fv=' + e.matches(':focus-visible') + ' indicatorOutline=' + ind.outlineStyle + '/' + ind.outlineWidth })) }
console.log(stops.join('\n'))
await b.close()
