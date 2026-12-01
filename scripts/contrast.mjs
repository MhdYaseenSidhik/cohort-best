// WCAG contrast of the token pairs used for text, in both themes.
import fs from 'node:fs'
const css = fs.readFileSync('src/styles/tokens.css', 'utf8')
const block = (sel) => { const i = css.indexOf(sel); const j = css.indexOf('}', i); return css.slice(i, j) }
const vars = (b) => Object.fromEntries([...b.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
const light = vars(block(':root {')); const dark = { ...light, ...vars(block("[data-theme='dark']")) }
const rgb = (c, bg) => { if (c.startsWith('#')) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] } const m = c.match(/rgba?\(([^)]+)\)/)[1].split(',').map(Number); if (m.length === 4 && bg) return m.slice(0, 3).map((v, i) => v * m[3] + bg[i] * (1 - m[3])); return m.slice(0, 3) }
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const pairs = [['text-1', 'surface-1'], ['text-2', 'surface-1'], ['text-3', 'surface-1'], ['text-3', 'surface-2'], ['text-1', 'surface-app'], ['accent', 'surface-1'], ['accent', 'accent-soft'], ['accent-contrast', 'accent'], ['success', 'surface-1'], ['danger', 'surface-1'], ['warning', 'warning-soft'], ['danger', 'danger-soft'], ['success', 'success-soft'], ['text-1', 'warning-soft'], ['text-1', 'info-soft'], ['text-2', 'surface-3']]
for (const [name, t] of [['light', light], ['dark', dark]]) {
  const base = rgb(t['surface-1'])
  for (const [f, b] of pairs) {
    const bg = rgb(t[b], base); const fg = rgb(t[f], bg)
    const r = ratio(fg, bg)
    console.log(`${name.padEnd(5)} ${f.padEnd(16)} on ${b.padEnd(12)} ${r.toFixed(2)} ${r >= 4.5 ? 'ok' : 'LOW'}`)
  }
}
