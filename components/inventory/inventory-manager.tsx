'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, PackageOpen, Plus, Search, Trash2 } from 'lucide-react'
import {
  INVENTORY_CATEGORIES,
  blankRecord,
  describeYield,
  type InventoryCategory,
  type InventoryRecord,
} from '@/lib/inventory/item'
import { Meter, Panel, SeverityBadge, StatCard, Tag } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useInventory } from '@/components/inventory/inventory-store'
import { PresetPicker } from '@/components/inventory/preset-picker'
import { useToday } from '@/components/hooks/use-today'
import { daysUntil, formatDayDelta, toISODate } from '@/lib/time'
import type { Severity } from '@/lib/severity'
import { cn } from '@/lib/utils'

function stockSeverity(item: InventoryRecord): Severity {
  if (item.target === null || item.target <= 0) return 'normal'
  const ratio = item.quantity / item.target
  return ratio === 0 ? 'critical' : ratio < 0.5 ? 'high' : ratio < 1 ? 'elevated' : 'normal'
}

export function InventoryManager() {
  const today = useToday()
  const { records, loading, error, persistent, save, saveMany, remove } = useInventory()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | InventoryCategory>('all')
  const [picking, setPicking] = useState(false)
  const [custom, setCustom] = useState(false)

  const expiresIn = (item: Pick<InventoryRecord, 'expires'>) =>
    today ? daysUntil(item.expires, today) : null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter(
      (r) =>
        (category === 'all' || r.category === category) &&
        (!q || [r.name, r.location, r.notes].some((f) => f.toLowerCase().includes(q))),
    )
  }, [records, query, category])

  const expiring = records.filter((r) => {
    const d = expiresIn(r)
    return d !== null && d <= 30
  })
  const belowTarget = records.filter((r) => r.target !== null && r.quantity < r.target)
  const uncounted = records.filter((r) => r.yield === null)

  async function addCustom(form: FormData) {
    const name = String(form.get('name') ?? '').trim()
    const quantity = Number(form.get('quantity'))
    if (!name || !Number.isFinite(quantity)) return
    const targetRaw = Number(form.get('target'))
    await save(
      blankRecord({
        name,
        category: (form.get('category') as InventoryCategory) ?? 'Equipment',
        quantity,
        unit: String(form.get('unit') || 'units'),
        target: Number.isFinite(targetRaw) && targetRaw > 0 ? targetRaw : null,
        location: String(form.get('location') || ''),
        expires: (form.get('expires') as string) || null,
        lastChecked: today ? toISODate(today) : null,
        // Freehand items contribute nothing to endurance until a yield is set.
        yield: null,
        yieldSource: 'unknown',
      }),
    )
    setCustom(false)
  }

  if (loading) {
    return (
      <Panel title="Inventory">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">
          Loading your inventory…
        </p>
      </Panel>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
          <p>
            <span className="font-semibold text-critical">Changes may not be saved. </span>
            {error}
          </p>
        </div>
      )}

      {!persistent && records.length > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-elevated/30 bg-elevated/5 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-elevated" aria-hidden="true" />
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">Storage is not guaranteed. </span>
            This browser has not granted persistent storage, so it may clear your inventory if you do
            not visit for a while. Install this app to your home screen, and export a backup.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tracked items"
          value={records.length}
          accent="primary"
          footer={`${INVENTORY_CATEGORIES.length} categories`}
        />
        <StatCard
          label="Below target"
          value={belowTarget.length}
          accent={belowTarget.length ? 'elevated' : 'normal'}
          footer="Restock recommended"
        />
        <StatCard
          label="Expiring ≤ 30 days"
          value={expiring.length}
          accent={expiring.length ? 'high' : 'normal'}
          footer="Rotate into daily use"
        />
        <StatCard
          label="Not counted yet"
          value={uncounted.length}
          accent={uncounted.length ? 'elevated' : 'normal'}
          footer="Needs a yield to affect endurance"
        />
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
        title="Inventory"
        description={
          records.length === 0
            ? 'Nothing recorded yet'
            : `${filtered.length} of ${records.length} items`
        }
        bodyClassName="p-0"
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => setCustom(true)}>
              Custom item
            </Button>
            <Button size="sm" onClick={() => setPicking(true)}>
              <Plus data-icon="inline-start" /> Add from catalogue
            </Button>
          </>
        }
      >
        {records.length === 0 ? (
          <EmptyState onBrowse={() => setPicking(true)} onCustom={() => setCustom(true)} />
        ) : (
          <>
            <div className="flex flex-col gap-2 border-b p-3 md:flex-row md:items-center">
              <div className="relative md:w-72">
                <label htmlFor="inv-search" className="sr-only">
                  Search inventory
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="inv-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, location, notes…"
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
                      category === c
                        ? 'border-primary/50 bg-primary/10 text-primary'
                        : 'bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-xs">
                <thead>
                  <tr className="border-b bg-surface text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                    <th scope="col" className="px-3 py-2 font-medium">Item</th>
                    <th scope="col" className="px-3 py-2 font-medium">Category</th>
                    <th scope="col" className="px-3 py-2 font-medium">Quantity</th>
                    <th scope="col" className="px-3 py-2 font-medium">Counts as</th>
                    <th scope="col" className="px-3 py-2 font-medium">Location</th>
                    <th scope="col" className="px-3 py-2 font-medium">Expires</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((item) => {
                    const sev = stockSeverity(item)
                    const d = expiresIn(item)
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-accent/40">
                        <td className="px-3 py-2.5">
                          <p className="font-medium">{item.name}</p>
                          {item.notes && (
                            <p className="text-[10px] text-muted-foreground">{item.notes}</p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{item.category}</td>
                        <td className="w-44 px-3 py-2.5">
                          {item.target !== null ? (
                            <div className="flex items-center gap-2">
                              <Meter value={item.quantity} max={item.target} severity={sev} />
                              <span className="shrink-0 font-mono text-[11px] whitespace-nowrap tabular">
                                {item.quantity}/{item.target}
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono text-[11px] tabular">
                              {item.quantity} {item.unit}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {item.yield ? (
                            <span className="text-[11px] text-muted-foreground">
                              {describeYield(item.yield)}
                            </span>
                          ) : (
                            <SeverityBadge severity="elevated" label="Not counted" />
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{item.location || '—'}</td>
                        <td
                          className={cn(
                            'px-3 py-2.5 font-mono text-[11px] tabular',
                            d !== null && d <= 30 ? 'text-high' : 'text-muted-foreground',
                          )}
                        >
                          {item.expires ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => void remove(item.id)}
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      <PresetPicker open={picking} onOpenChange={setPicking} onAdd={saveMany} />

      <Dialog open={custom} onOpenChange={setCustom}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add a custom item</DialogTitle>
            <DialogDescription>
              For anything not in the catalogue. It will be tracked, but will not count toward
              endurance until a yield is set.
            </DialogDescription>
          </DialogHeader>
          <form id="add-custom" action={addCustom} className="grid grid-cols-2 gap-3">
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="ci-name" className="text-xs">Name</Label>
              <Input id="ci-name" name="name" required maxLength={80} className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ci-cat" className="text-xs">Category</Label>
              <Select name="category" defaultValue="Equipment">
                <SelectTrigger id="ci-cat" className="h-8 w-full text-xs">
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
              <Label htmlFor="ci-unit" className="text-xs">Unit</Label>
              <Input id="ci-unit" name="unit" placeholder="units" className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ci-qty" className="text-xs">Quantity</Label>
              <Input id="ci-qty" name="quantity" type="number" min={0} step="any" required className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ci-target" className="text-xs">Target (optional)</Label>
              <Input id="ci-target" name="target" type="number" min={0} step="any" className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ci-loc" className="text-xs">Location</Label>
              <Input id="ci-loc" name="location" className="h-8 text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ci-exp" className="text-xs">Expires</Label>
              <Input id="ci-exp" name="expires" type="date" className="h-8 text-xs" />
            </div>
          </form>
          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setCustom(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="add-custom">Add item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function EmptyState({ onBrowse, onCustom }: { onBrowse: () => void; onCustom: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-md border bg-surface" aria-hidden="true">
        <PackageOpen className="size-5 text-muted-foreground" />
      </span>
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-sm font-semibold">Your inventory is empty</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Add what you actually have. The catalogue covers common supplies with verified yields, so a
          4 L jug counts as 4 litres and a cord of wood counts as its real energy content — which is
          what lets the app tell you how long you would last.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" onClick={onBrowse}>
          <Plus data-icon="inline-start" /> Add from catalogue
        </Button>
        <Button size="sm" variant="outline" onClick={onCustom}>
          Add a custom item
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">Everything stays on this device.</p>
    </div>
  )
}
