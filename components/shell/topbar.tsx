'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { Bell, ChevronDown, MapPin, Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { SeverityDot } from '@/components/riq/primitives'
import { ALERTS } from '@/lib/data'
import { Logo } from './logo'
import { SidebarNav } from './sidebar-nav'

const REGIONS = ['Halifax Regional Municipality, NS', 'Cape Breton, NS', 'Moncton, NB', 'Saint John, NB', "St. John's, NL", 'Charlottetown, PE']

export function Topbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [region, setRegion] = useState(REGIONS[0])

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur md:gap-3 md:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
        <Menu className="size-4" />
      </Button>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
          <SheetHeader className="border-b p-4">
            <SheetTitle>
              <Logo />
            </SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto p-3">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm" className="h-8 max-w-[52vw] gap-2 bg-card font-normal md:max-w-none">
              <MapPin className="size-3.5 text-primary" />
              <span className="truncate text-xs">{region}</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </Button>
          }
        />
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Monitored region</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={region} onValueChange={(v) => setRegion(v as string)}>
              {REGIONS.map((r) => (
                <DropdownMenuRadioItem key={r} value={r} className="text-xs">
                  {r}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="relative hidden max-w-md flex-1 md:block">
        <label htmlFor="global-search" className="sr-only">
          Search intelligence, inventory and plans
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id="global-search"
          type="search"
          placeholder="Search incidents, assets, inventory…"
          className="h-8 w-full rounded-md border bg-card pr-12 pl-8 text-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-sm border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          ⌘K
        </kbd>
      </div>

      <div className="ml-auto flex items-center gap-1 md:gap-2">
        <RefreshIndicator />
        <Notifications />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}

function RefreshIndicator() {
  const [seconds, setSeconds] = useState(12)
  const [spinning, setSpinning] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s >= 59 ? 0 : s + 1)), 1000)
    return () => clearInterval(id)
  }, [])

  function refresh() {
    setSpinning(true)
    setTimeout(() => {
      setSeconds(0)
      setSpinning(false)
    }, 900)
  }

  return (
    <button
      type="button"
      onClick={refresh}
      aria-label="Refresh data feeds"
      className="hidden h-8 items-center gap-2 rounded-md border bg-card px-2.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex"
    >
      <SeverityDot severity="normal" pulse />
      <span className="font-mono tabular">
        LIVE · <span aria-live="polite">{spinning ? 'syncing' : `${seconds}s ago`}</span>
      </span>
      <RefreshCw className={cn('size-3.5', spinning && 'animate-spin')} aria-hidden="true" />
    </button>
  )
}

function Notifications() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${ALERTS.length} unread`}>
            <Bell className="size-4" />
            <span className="absolute top-1.5 right-1.5 flex size-3.5 items-center justify-center rounded-full bg-critical font-mono text-[9px] font-bold text-background">
              {ALERTS.length}
            </span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between">
            Active regional alerts
            <span className="font-mono text-[10px] text-muted-foreground">{ALERTS.length} unread</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {ALERTS.map((a) => (
          <DropdownMenuItem key={a.id} className="flex items-start gap-2.5 py-2">
            <SeverityDot severity={a.severity} className="mt-1.5" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs font-medium">{a.title}</span>
              <span className="text-[11px] text-muted-foreground">
                {a.region} · {a.time}
              </span>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/alerts" />} className="justify-center text-xs text-primary">
          View all alerts
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const isDark = !mounted || resolvedTheme === 'dark'

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  )
}

function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2 rounded-md py-1 pr-1.5 pl-1 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Account menu"
          >
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/15 font-mono text-[11px] font-semibold text-primary">
              DM
            </span>
            <span className="hidden flex-col items-start leading-tight xl:flex">
              <span className="text-xs font-medium">Dana MacLeod</span>
              <span className="text-[10px] text-muted-foreground">Household admin</span>
            </span>
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>dana@macleod.family</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/household" />}>Household profile</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
