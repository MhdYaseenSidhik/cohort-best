import { Activity, Boxes, Gauge, LayoutDashboard, Scale, TrendingUp, Truck } from 'lucide-react'
import type { ReactElement } from 'react'
import { NAV } from './nav'

const ICONS: Record<string, ReactElement> = {
  layout: <LayoutDashboard size={16} aria-hidden />,
  gauge: <Gauge size={16} aria-hidden />,
  boxes: <Boxes size={16} aria-hidden />,
  truck: <Truck size={16} aria-hidden />,
  activity: <Activity size={16} aria-hidden />,
  trending: <TrendingUp size={16} aria-hidden />,
  scale: <Scale size={16} aria-hidden />,
}

export function SideNav({ view, search }: { view: string; search: string }) {
  return (
    <nav aria-label="Screens" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {NAV.map((n) => {
        const on = n.id === view
        return (
          <a
            key={n.id}
            href={`${search}#/${n.id}`}
            aria-current={on ? 'page' : undefined}
            className={`flex h-c-lg shrink-0 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-sm font-medium transition-colors md:h-c-md ${on ? 'bg-accent-soft text-accent' : 'text-t2 hover:bg-s2 hover:text-t1'}`}
          >
            {ICONS[n.icon]}
            {n.label}
          </a>
        )
      })}
    </nav>
  )
}
