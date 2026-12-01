// Independent re-check of design-review item 10 (accessibility): measured target sizes, keyboard reach, visible focus.
import { createRequire } from 'node:module'
import fs from 'node:fs'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const PORT = process.argv[2]
const SCREENS = ['overview', 'scorecard', 'health', 'replenishment', 'consumption', 'forecast', 'plan']
const out = []
const b = await chromium.launch()
for (const width of [390, 1440]) for (const scheme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: width === 390, isMobile: width === 390 })
  const p = await ctx.newPage()
  const errs = []
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', (e) => errs.push(String(e)))
  for (const s of SCREENS) {
    await p.goto(`http://127.0.0.1:${PORT}/#/${s}`)
    await p.waitForSelector('h1')
    await p.waitForFunction(() => !document.querySelector('[role=status]'), null, { timeout: 30000 }).catch(() => {})
    await p.waitForTimeout(900)
    // 1. measured targets: every interactive element with its own box (checkbox: the label that wraps it)
    const targets = await p.evaluate(() => {
      const kind = (e) => e.tagName === 'INPUT' && e.type === 'checkbox' ? 'checkbox-input' : e.tagName === 'INPUT' ? 'input' : e.tagName.toLowerCase() + (e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : '')
      const els = [...document.querySelectorAll('a[href],button,select,input,[role=radio],[role=tab],[tabindex="0"]')]
      return els.map((e) => {
        const lab = e.tagName === 'INPUT' && e.type === 'checkbox' ? e.closest('label') : null
        const r = (lab ?? e).getBoundingClientRect()
        const st = getComputedStyle(e)
        return { kind: kind(e), name: (e.getAttribute('aria-label') || e.innerText || e.title || e.id || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), hidden: st.visibility === 'hidden' || st.display === 'none' || (!lab && r.width === 0), inTable: !!e.closest('tbody') }
      }).filter((t) => !t.hidden)
    })
    // 2. keyboard: tab through, record each stop's visible focus indicator
    await p.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0) })
    const stops = []
    let first = null
    for (let i = 0; i < 160; i++) {
      await p.keyboard.press('Tab')
      const st = await p.evaluate(() => {
        const e = document.activeElement
        if (!e || e === document.body) return null
        const cs = getComputedStyle(e)
        let ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2
        let how = 'outline ' + cs.outlineWidth
        if (e.tagName === 'INPUT' && e.type === 'checkbox') {
          const box = e.parentElement.querySelector('span[aria-hidden]')
          const bs = box ? getComputedStyle(box) : null
          ring = !!bs && bs.outlineStyle !== 'none' && parseFloat(bs.outlineWidth) >= 2
          how = 'sibling box outline ' + (bs?.outlineWidth)
        }
        const r = e.getBoundingClientRect()
        return { id: e.tagName + '#' + (e.id || '') + '|' + (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 30), ring, how, role: e.getAttribute('role'), inView: r.bottom > 0 && r.top < innerHeight }
      })
      if (!st) continue
      if (first === null) first = st.id
      else if (st.id === first && stops.length > 3) break
      stops.push(st)
    }
    // reachable = interactive elements that appeared in tab order vs all interactive (excluding tabindex -1)
    const total = await p.evaluate(() => [...document.querySelectorAll('a[href],button:not([disabled]),select:not([disabled]),input:not([disabled]):not([type=hidden]),[tabindex="0"]')].filter((e) => e.tabIndex >= 0 && getComputedStyle(e).display !== 'none').length)
    // 3. chart toolbar + slider handle
    const charts = await p.evaluate(() => [...document.querySelectorAll('[role=img][tabindex="0"]')].map((e) => ({ label: e.getAttribute('aria-label').slice(0, 50), canvasH: e.querySelector('canvas')?.getBoundingClientRect().height })))
    const row = { width, scheme, screen: s, targets, stopsN: stops.length, noRing: stops.filter((x) => !x.ring).map((x) => x.id + ' ' + x.how), total, charts, errs: [...errs] }
    out.push(row); errs.length = 0
  }
  await ctx.close()
}
await b.close()
fs.writeFileSync('review/a11y-recheck.json', JSON.stringify(out))
// summary
const under = {}
for (const r of out) for (const t of r.targets) {
  const min = r.width === 390 ? 40 : 32
  if ((t.h < min || t.w < min) && !(t.kind === 'a[href]' && t.w > 150) ) {
    const k = `${r.width} ${t.kind} "${t.name}" ${t.w}x${t.h}`
    ;(under[k] ??= new Set()).add(r.scheme + '/' + r.screen)
  }
}
console.log(JSON.stringify({ rows: out.length, under: Object.fromEntries(Object.entries(under).map(([k, v]) => [k, [...v].length + ' views'])) }, null, 1))
for (const r of out.filter((r) => r.noRing.length || r.errs.length)) console.log('FOCUS/ERR', r.width, r.scheme, r.screen, r.noRing, r.errs)
for (const r of out) console.log(r.width, r.scheme.padEnd(5), r.screen.padEnd(13), 'tab stops', r.stopsN, '/ focusable', r.total, 'charts', r.charts.length)
