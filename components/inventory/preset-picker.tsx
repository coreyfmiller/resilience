'use client'

import { useMemo, useState } from 'react'
import { Check, Minus, Plus, Search } from 'lucide-react'
import {
  INVENTORY_CATEGORIES,
  PRESETS,
  describeYield,
  recordFromPreset,
  type InventoryCategory,
  type InventoryRecord,
  type Preset,
} from '@/lib/inventory/item'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/**
 * Click-to-add catalogue.
 *
 * The point is speed with correctness: picking "Bottled water — 4 L jug" sets
 * the yield to 4 litres per unit from the vetted catalogue, so the engine gets
 * a right answer without the user typing an energy density. Freehand entry
 * stays available but is marked unverified.
 */
export function PresetPicker({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (records: InventoryRecord[]) => Promise<void> | void
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | InventoryCategory>('all')
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PRESETS.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (!q || p.label.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
    )
  }, [query, category])

  const selected = Object.entries(quantities).filter(([, n]) => n > 0)
  const selectedCount = selected.length

  function bump(id: string, delta: number) {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta)
      if (next === 0) {
        const { [id]: _removed, ...rest } = prev
        return rest
      }
      return { ...prev, [id]: next }
    })
  }

  function setQuantity(id: string, value: number) {
    setQuantities((prev) => {
      if (!Number.isFinite(value) || value <= 0) {
        const { [id]: _removed, ...rest } = prev
        return rest
      }
      return { ...prev, [id]: value }
    })
  }

  async function commit() {
    if (selectedCount === 0) return
    setSaving(true)
    try {
      await onAdd(selected.map(([presetId, quantity]) => recordFromPreset(presetId, quantity)))
      setQuantities({})
      setQuery('')
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  function reset(next: boolean) {
    if (!next) {
      setQuantities({})
      setQuery('')
    }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b p-4">
          <DialogTitle>Add from catalogue</DialogTitle>
          <DialogDescription>
            Common supplies with verified yields. Set a quantity on everything you have, then add it
            all at once.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 border-b p-3">
          <div className="relative">
            <label htmlFor="preset-search" className="sr-only">
              Search the catalogue
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="preset-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search water, rice, propane, generator…"
              className="h-9 w-full rounded-md border bg-surface pr-3 pl-8 text-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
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

        <ul className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <li className="p-6 text-center text-xs text-muted-foreground">
              Nothing matches. You can still add it by hand with “Custom item”.
            </li>
          )}
          {filtered.map((preset) => (
            <PresetRow
              key={preset.id}
              preset={preset}
              quantity={quantities[preset.id] ?? 0}
              onBump={(d) => bump(preset.id, d)}
              onSet={(v) => setQuantity(preset.id, v)}
            />
          ))}
        </ul>

        <DialogFooter className="items-center justify-between gap-2 border-t p-3 sm:justify-between">
          <span aria-live="polite" className="text-[11px] text-muted-foreground">
            {selectedCount === 0
              ? 'Nothing selected'
              : `${selectedCount} item${selectedCount === 1 ? '' : 's'} ready to add`}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => reset(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={commit} disabled={selectedCount === 0 || saving}>
              {saving ? 'Adding…' : `Add ${selectedCount || ''}`.trim()}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PresetRow({
  preset,
  quantity,
  onBump,
  onSet,
}: {
  preset: Preset
  quantity: number
  onBump: (delta: number) => void
  onSet: (value: number) => void
}) {
  const active = quantity > 0
  const inputId = `qty-${preset.id}`

  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-md border px-3 py-2 transition-colors',
        active ? 'border-primary/40 bg-primary/5' : 'border-transparent hover:bg-accent/40',
      )}
    >
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-sm border',
          active ? 'border-primary bg-primary' : 'border-muted-foreground/40',
        )}
        aria-hidden="true"
      >
        {active && <Check className="size-3 text-primary-foreground" />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{preset.label}</p>
        <p className="truncate text-[10px] text-muted-foreground">
          {describeYield(preset.yield)} · {preset.source}
        </p>
      </div>

      <div className="flex items-center gap-1">
        <Button
          size="icon"
          variant="outline"
          className="size-7"
          onClick={() => onBump(-1)}
          disabled={quantity === 0}
          aria-label={`Decrease ${preset.label}`}
        >
          <Minus className="size-3" />
        </Button>
        <label htmlFor={inputId} className="sr-only">
          Quantity of {preset.label}
        </label>
        <input
          id={inputId}
          type="number"
          min={0}
          step="any"
          value={quantity || ''}
          placeholder="0"
          onChange={(e) => onSet(Number(e.target.value))}
          className="h-7 w-16 rounded-md border bg-surface px-1.5 text-center font-mono text-xs tabular placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
        <Button
          size="icon"
          variant="outline"
          className="size-7"
          onClick={() => onBump(1)}
          aria-label={`Increase ${preset.label}`}
        >
          <Plus className="size-3" />
        </Button>
        <span className="w-16 shrink-0 truncate text-[10px] text-muted-foreground">{preset.unit}</span>
      </div>
    </li>
  )
}
