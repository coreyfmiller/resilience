'use client'

import { useState, type ReactNode } from 'react'
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Logo } from './logo'
import { SidebarNav } from './sidebar-nav'
import { Topbar } from './topbar'

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <div className={cn('flex h-14 items-center border-b border-sidebar-border', collapsed ? 'justify-center' : 'px-4')}>
          <Logo collapsed={collapsed} />
        </div>
        <div className={cn('flex-1 overflow-y-auto py-4', collapsed ? 'px-2' : 'px-3')}>
          <SidebarNav collapsed={collapsed} />
        </div>
        <div className={cn('flex flex-col gap-2 border-t border-sidebar-border p-3')}>
          {!collapsed && (
            <div className="flex items-start gap-2 rounded-md border border-sidebar-border bg-background/40 p-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-medium">Household plan · Halifax</p>
                <p className="text-[11px] leading-snug text-muted-foreground">Target: 30 days · 4 members</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex h-8 items-center gap-2 rounded-md text-xs text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
              collapsed ? 'justify-center' : 'px-2.5',
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-4" aria-hidden="true" /> : <PanelLeftClose className="size-4" aria-hidden="true" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 py-5 md:px-6 lg:py-6">{children}</main>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-[11px] text-muted-foreground md:px-6">
          <p>ResilienceIQ · Illustrative demonstration environment. All incidents, figures and locations are simulated.</p>
          <p className="font-mono">Build 2026.12 · Atlantic Canada</p>
        </footer>
      </div>
    </div>
  )
}
