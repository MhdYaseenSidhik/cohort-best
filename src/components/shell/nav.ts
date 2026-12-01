export interface NavItem { id: string; label: string; icon: string }

export const NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: 'layout' },
  { id: 'scorecard', label: 'KPI scorecard', icon: 'gauge' },
  { id: 'health', label: 'Inventory health', icon: 'boxes' },
  { id: 'replenishment', label: 'Replenishment', icon: 'truck' },
  { id: 'consumption', label: 'Daily consumption', icon: 'activity' },
  { id: 'forecast', label: 'Demand forecast', icon: 'trending' },
  { id: 'plan', label: 'Plan vs actual', icon: 'scale' },
]

export function currentView(hash: string): string {
  const id = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  return NAV.some((n) => n.id === id) ? id : 'overview'
}
