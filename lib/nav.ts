import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bot,
  Calculator,
  ClipboardCheck,
  FlaskConical,
  Gauge,
  Home,
  ListChecks,
  Map,
  Network,
  Package,
  Radar,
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

export const NAV: NavGroup[] = [
  {
    label: 'Intelligence',
    items: [
      { label: 'Command Centre', href: '/', icon: Gauge },
      { label: 'Threat Intelligence', href: '/threats', icon: Radar, badge: '12' },
      { label: 'Infrastructure Status', href: '/infrastructure', icon: Network },
      { label: 'Regional Risk Map', href: '/risk-map', icon: Map },
    ],
  },
  {
    label: 'Preparedness',
    items: [
      { label: 'Household Overview', href: '/household', icon: Home },
      { label: 'Family Members', href: '/members', icon: Users },
      { label: 'Preparedness Assessment', href: '/assessment', icon: ClipboardCheck },
      { label: 'Emergency Inventory', href: '/inventory', icon: Package },
      { label: 'Scenario Simulator', href: '/simulator', icon: FlaskConical },
      { label: 'Calculators', href: '/calculators', icon: Calculator },
      { label: 'Preparedness Plans', href: '/plans', icon: ListChecks },
    ],
  },
  {
    label: 'Resources',
    items: [
      { label: 'AI Assistant', href: '/assistant', icon: Bot },
      { label: 'Knowledge Centre', href: '/knowledge', icon: BookOpen },
      { label: 'Alerts', href: '/alerts', icon: AlertTriangle, badge: '4' },
      { label: 'Settings', href: '/settings', icon: Settings },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV.flatMap((g) => g.items)

export const PULSE_ICON = Activity
