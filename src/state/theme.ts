import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'inv-theme'

const systemTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

/** Follows the system until the toggle is used; then stores the choice on <html data-theme>. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
    return stored === 'light' || stored === 'dark' ? stored : systemTheme()
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const on = () => { if (!localStorage.getItem(KEY)) setTheme(systemTheme()) }
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const toggle = () => setTheme((t) => {
    const n = t === 'dark' ? 'light' : 'dark'
    localStorage.setItem(KEY, n)
    return n
  })
  return [theme, toggle]
}
