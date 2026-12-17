import {
  Activity,
  BookOpen,
  Bot,
  Calculator,
  ClipboardCheck,
  FlaskConical,
  Home,
  ListChecks,
  Package,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  badge?: string
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

/**
 * This is a prepping system, not an alerting system.
 *
 * The threat intelligence, infrastructure status, regional risk map and alert
 * routes were removed deliberately. A weather map duplicates what every phone
 * already does; the value is translating conditions into consequences for a
 * specific household, which belongs in the preparedness screens rather than a
 * monitoring dashboard.
 */
export const NAV: NavGroup[] = [
  {
    label: 'Household',
    items: [
      { label: 'Overview', href: '/', icon: Home },
      { label: 'Family Members', href: '/members', icon: Users },
      { label: 'Preparedness Assessment', href: '/assessment', icon: ClipboardCheck },
    ],
  },
  {
    label: 'Supplies',
    items: [
      { label: 'Inventory', href: '/inventory', icon: Package },
      { label: 'Calculators', href: '/calculators', icon: Calculator },
      { label: 'Plans', href: '/plans', icon: ListChecks },
    ],
  },
  {
    label: 'Planning',
    items: [
      { label: 'Scenario Simulator', href: '/simulator', icon: FlaskConical },
      { label: 'Knowledge Centre', href: '/knowledge', icon: BookOpen },
      { label: 'Assistant', href: '/assistant', icon: Bot },
      { label: 'Settings', href: '/settings', icon: Settings },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV.flatMap((g) => g.items)

export const PULSE_ICON = Activity
