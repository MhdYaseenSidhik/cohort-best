import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
for (const s of ['replenishment', 'health']) {
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/${s}`); await p.waitForSelector('h1'); await p.waitForTimeout(1500)
const set = await p.evaluate(() => [...document.querySelectorAll('a[href],button:not([disabled]),select:not([disabled]),input:not([disabled]):not([type=hidden]),[tabindex="0"]')].filter((e) => e.tabIndex >= 0).map((e) => e.tagName+'#'+e.id+'|'+(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,25)))
const seen = new Set(); const order = []
for (let i = 0; i < 120; i++) { await p.keyboard.press('Tab'); const id = await p.evaluate(() => { const e = document.activeElement; return e === document.body ? null : e.tagName+'#'+e.id+'|'+(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,25) }); if (id) { order.push(id); seen.add(id) } }
const missing = set.filter((x) => !seen.has(x))
console.log(s, 'focusable', set.length, 'distinct reached by Tab', [...seen].length, 'NOT reached:', missing.length, missing.slice(0,5))
}
await b.close()
