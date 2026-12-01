import { createRequire } from 'node:module'
const require = createRequire('/usr/local/lib/node_modules/')
const { chromium } = require('playwright')
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
await p.goto(`http://127.0.0.1:${process.argv[2]}/#/scorecard`); await p.waitForSelector('h1'); await p.waitForTimeout(1000)
console.log(await p.evaluate(() => [...document.body.innerText.matchAll(/.{12}(lorem|TODO|TBD|undefined|NaN).{8}/gi)].map((m) => m[0]).slice(0,4)))
console.log('strict word match:', await p.evaluate(() => /\b(lorem|TODO|TBD|undefined|NaN)\b/i.test(document.body.innerText)))
await b.close()
