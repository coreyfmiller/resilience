'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Plus, Search } from 'lucide-react'
import { INVENTORY, INVENTORY_CATEGORIES, type InventoryCategory, type InventoryItem } from '@/lib/data'
import { Meter, Panel, SeverityBadge, StatCard, Tag } from '@/components/riq/primitives'
import { useToday } from '@/components/hooks/use-today'
import { daysUntil, formatDayDelta, toISODate } from '@/lib/time'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Severity } from '@/lib/severity'
import { cn } from '@/lib/utils'

function stockSeverity(i: InventoryItem): Severity {
  const r = i.quantity / i.target
  return r === 0 ? 'critical' : r < 0.5 ? 'high' : r < 1 ? 'elevated' : 'normal'
}

export function InventoryManager() {
  const today = useToday()
  const [items, setItems] = useState(INVENTORY)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | InventoryCategory>('all')
  const [adding, setAdding] = useState(false)

  /** Days until an item expires, or null before the clock resolves on the client. */
  const expiresIn = (item: Pick<InventoryItem, 'expires'>) =>
    today ? daysUntil(item.expires, today) : null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(
      (i) => (category === 'all' || i.category === category) && (!q || [i.name, i.location, i.id].some((f) => f.toLowerCase().includes(q))),
    )
  }, [items, query, category])

  const expiring = items.filter((i) => {
    const d = expiresIn(i)
    return d !== null && d <= 30
  })
  const missing = items.filter((i) => i.quantity === 0)
  const belowTarget = items.filter((i) => i.quantity < i.target)

  function addItem(form: FormData) {
    const name = String(form.get('name') ?? '').trim()
    const quantity = Number(form.get('quantity'))
    const target = Number(form.get('target'))
    if (!name || !Number.isFinite(quantity) || !Number.isFinite(target)) return
    setItems((s) => [
      {
        id: `INV-${String(s.length + 1).padStart(3, '0')}`,
        name,
        category: (form.get('category') as InventoryCategory) ?? 'Equipment',
        quantity,
        unit: String(form.get('unit') || 'units'),
        target,
        location: String(form.get('location') || '—'),
        expires: (form.get('expires') as string) || null,
        daysCovered: 0,
        lastChecked: today ? toISODate(today) : '—',
      },
      ...s,
    ])
    setAdding(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Tracked items" value={items.length} accent="primary" footer={`${INVENTORY_CATEGORIES.length} categories`} />
        <StatCard label="Below target" value={belowTarget.length} accent="elevated" footer="Restock recommended" />
        <StatCard label="Missing entirely" value={missing.length} accent="critical" footer={missing.map((m) => m.name.split(' ')[0]).join(', ')} />
        <StatCard label="Expiring ≤ 30 days" value={expiring.length} accent="high" footer="Rotate into daily use" />
      </div>

      {expiring.length > 0 && (
        <div className="flex flex-col gap-2 rounded-md border border-high/30 bg-high/5 p-3 md:flex-row md:items-center">
          <span className="flex items-center gap-2 text-xs font-semibold text-high">
            <AlertTriangle className="size-3.5" aria-hidden="true" /> Expiry warnings
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {expiring.map((e) => (
              <li key={e.id}>
                <Tag className="border-high/30 text-foreground">
                  {e.name} · {formatDayDelta(expiresIn(e) ?? 0)}
                </Tag>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Panel
        title="Inventory Register"
        description={`${filtered.length} of ${items.length} items`}
        bodyClassName="p-0"
        actions={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus data-icon="inline-start" /> Add item
          </Button>
        }
      >
        <div className="flex flex-col gap-2 border-b p-3 md:flex-row md:items-center">
          <div className="relative md:w-72">
            <label htmlFor="inv-search" className="sr-only">Search inventory</label>
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="inv-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, location, ID…"
              className="h-8 w-full rounded-md border bg-surface pr-3 pl-8 text-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category filter">
            {(['all', ...INVENTORY_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  'h-7 rounded-md border px-2 text-[11px] font-medium capitalize transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  category === c ? 'border-primary/50 bg-primary/10 text-primary' : 'bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-xs">
            <thead>
              <tr className="border-b bg-surface text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                <th scope="col" className="px-3 py-2 font-medium">Item</th>
                <th scope="col" className="px-3 py-2 font-medium">Category</th>
                <th scope="col" className="px-3 py-2 font-medium">Stock vs target</th>
                <th scope="col" className="px-3 py-2 font-medium">Status</th>
                <th scope="col" className="px-3 py-2 font-medium">Location</th>
                <th scope="col" className="px-3 py-2 font-medium">Expires</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Days covered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((i) => {
                const sev = stockSeverity(i)
                const d = expiresIn(i)
                return (
                  <tr key={i.id} className="transition-colors hover:bg-accent/40">
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{i.name}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {i.id}
                        {i.notes ? ` · ${i.notes}` : ''}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{i.category}</td>
                    <td className="w-48 px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Meter value={i.quantity} max={i.target} severity={sev} />
                        <span className="shrink-0 font-mono text-[11px] whitespace-nowrap tabular">
                          {i.quantity}/{i.target} {i.unit}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <SeverityBadge severity={sev} label={sev === 'normal' ? 'Stocked' : sev === 'critical' ? 'Missing' : 'Low'} />
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{i.location}</td>
                    <td className={cn('px-3 py-2.5 font-mono text-[11px] tabular', d !== null && d <= 30 ? 'text-high' : 'text-muted-foreground')}>
                      {i.expires ?? '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular">{i.daysCovered}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add inventory item</DialogTitle>
            <DialogDescription>Track a new supply against your household target.</DialogDescription>
          </DialogHeader>
          <form
            id="add-item"
            action={addItem}
            className="grid grid-cols-2 gap-3"
          >
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="ai-name" className="text-xs">Name</Label>
              <Input id="ai-name" name="name" required maxLength={80} className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-cat" className="text-xs">Category</Label>
              <Select name="category" defaultValue="Equipment">
                <SelectTrigger id="ai-cat" className="h-8 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-unit" className="text-xs">Unit</Label>
              <Input id="ai-unit" name="unit" placeholder="units" className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-qty" className="text-xs">Quantity</Label>
              <Input id="ai-qty" name="quantity" type="number" min={0} required className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-target" className="text-xs">Target</Label>
              <Input id="ai-target" name="target" type="number" min={1} required className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-loc" className="text-xs">Location</Label>
              <Input id="ai-loc" name="location" className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-exp" className="text-xs">Expires</Label>
              <Input id="ai-exp" name="expires" type="date" className="h-8 text-xs" />
            </div>
          </form>
          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="add-item">Add item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
