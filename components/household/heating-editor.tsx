'use client'

import { AlertTriangle, Check, Flame, Plus, Trash2, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useProfile } from '@/components/household/profile-store'
import {
  HEAT_SOURCES,
  WOOD_CONDITION_LABEL,
  ZONE_FACTOR,
  ZONE_LABEL,
  ZONE_NOTE,
  heatSourceStatus,
  heatingRisks,
  newHeatSourceId,
  type HeatingContext,
  type HeatingZone,
  type HeatSourceType,
  type WoodCondition,
} from '@/lib/household/heating'
import { useInventory } from '@/components/inventory/inventory-store'
import { toSupplyItems } from '@/lib/inventory/item'
import { aggregateSupply, hasCapability } from '@/lib/engine/supply'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

const ORDER: HeatSourceType[] = [
  'heat-pump',
  'electric-furnace',
  'electric-baseboard',
  'gas-furnace',
  'oil-furnace',
  'propane-furnace',
  'pellet-stove',
  'wood-stove',
  'wood-fireplace',
  'propane-portable',
  'kerosene-portable',
]

/**
 * Multi-select heating editor.
 *
 * Households layer heating, so this is a list rather than a choice. It also
 * shows, per source, whether it would actually run in an outage given the
 * household's backup power — which is the distinction a single "needs
 * electricity" flag could not make.
 */
export function HeatingEditor() {
  const { profile, update } = useProfile()
  const { records } = useInventory()
  const sources = profile.heatSources
  const context: HeatingContext = {
    backupPowerKw: profile.backupPowerKw,
    outdoorTempC: profile.planningOutdoorTempC,
    pipedGasAvailable: profile.pipedGasAvailable,
  }
  const statuses = heatSourceStatus(sources, context)
  const offGrid = statuses.filter((s) => s.availableOffGrid)

  const availability = aggregateSupply(toSupplyItems(records))
  const risks = heatingRisks(sources, context, {
    hasCODetector: hasCapability(availability, 'detect-co'),
    indoorTargetC: profile.indoorTargetC,
  })

  function toggle(type: HeatSourceType) {
    const existing = sources.find((s) => s.type === type)
    if (existing) {
      void update({ heatSources: sources.filter((s) => s.id !== existing.id) })
      return
    }
    void update({
      heatSources: [
        ...sources,
        { id: newHeatSourceId(), type, isPrimary: sources.length === 0 },
      ],
    })
  }

  function setPrimary(id: string) {
    void update({
      heatSources: sources.map((s) => ({ ...s, isPrimary: s.id === id })),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="backup-kw" className="text-xs">
          Backup power output (kW)
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id="backup-kw"
            type="number"
            min={0}
            step="0.5"
            value={profile.backupPowerKw}
            onChange={(e) => void update({ backupPowerKw: Number(e.target.value) || 0 })}
            className="h-8 w-28 text-xs"
          />
          <span className="text-xs text-muted-foreground">kW continuous</span>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Your generator's continuous rating, or inverter capacity. A 3,500 W generator is 3.5 kW.
          This decides which heating can actually run in an outage — and it is why an electric
          furnace and an oil furnace are completely different situations despite both needing power.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium">What heat do you have? Select all that apply.</span>
        <ul className="flex flex-col gap-1.5">
          {ORDER.map((type) => {
            const spec = HEAT_SOURCES[type]
            const selected = sources.find((s) => s.type === type)
            const status = statuses.find((s) => s.source.type === type)
            return (
              <li key={type}>
                <div
                  className={cn(
                    'flex flex-col gap-2 rounded-md border p-2.5 transition-colors',
                    selected ? 'border-primary/40 bg-primary/5' : 'bg-surface',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={!!selected}
                      onClick={() => toggle(type)}
                      className="mt-0.5 shrink-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      aria-label={spec.label}
                    >
                      <span
                        className={cn(
                          'flex size-4 items-center justify-center rounded-sm border',
                          selected ? 'border-primary bg-primary' : 'border-muted-foreground/40',
                        )}
                      >
                        {selected && <Check className="size-3 text-primary-foreground" />}
                      </span>
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => toggle(type)}
                        className="flex flex-wrap items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <span className="text-xs font-semibold">{spec.label}</span>
                        {spec.typicalDrawKw === 0 ? (
                          <span className="flex items-center gap-1 rounded-sm border border-normal/30 bg-normal/10 px-1.5 text-[10px] text-normal">
                            <Flame className="size-2.5" aria-hidden="true" /> No power needed
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded-sm border px-1.5 font-mono text-[10px] text-muted-foreground tabular">
                            <Zap className="size-2.5" aria-hidden="true" /> {spec.typicalDrawKw} kW
                          </span>
                        )}
                      </button>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">{spec.note}</p>

                      {selected && status && !status.availableOffGrid && (
                        <p className="mt-1 flex items-start gap-1.5 rounded-sm border border-high/25 bg-high/5 p-1.5 text-[11px] text-high">
                          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                          <span>Will not run in an outage. {status.reason}</span>
                        </p>
                      )}
                    </div>

                    {selected && sources.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPrimary(selected.id)}
                        className={cn(
                          'shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          selected.isPrimary
                            ? 'bg-primary/15 font-semibold text-primary'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {selected.isPrimary ? 'Primary' : 'Make primary'}
                      </button>
                    )}
                  </div>

                  {selected && spec.typicalDrawKw > 0 && (
                    <div className="flex items-center gap-2 pl-6">
                      <Label htmlFor={`draw-${type}`} className="text-[11px] text-muted-foreground">
                        Actual draw
                      </Label>
                      <Input
                        id={`draw-${type}`}
                        type="number"
                        min={0}
                        step="0.1"
                        value={selected.drawKwOverride ?? ''}
                        placeholder={String(spec.typicalDrawKw)}
                        onChange={(e) => {
                          const v = e.target.value === '' ? undefined : Number(e.target.value)
                          void update({
                            heatSources: sources.map((s) =>
                              s.id === selected.id ? { ...s, drawKwOverride: v } : s,
                            ),
                          })
                        }}
                        className="h-7 w-20 text-xs"
                      />
                      <span className="text-[11px] text-muted-foreground">
                        kW {selected.drawKwOverride === undefined && '(using typical)'}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-4 border-t pt-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="heat-zone" className="text-xs">
            In a long outage, how much would you heat?
          </Label>
          <Select
            value={profile.heatingZone}
            onValueChange={(v) => void update({ heatingZone: v as HeatingZone })}
          >
            <SelectTrigger id="heat-zone" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(ZONE_LABEL) as HeatingZone[]).map((z) => (
                <SelectItem key={z} value={z}>
                  {ZONE_LABEL[z]} — {Math.round(ZONE_FACTOR[z] * 100)}% of full demand
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {ZONE_NOTE[profile.heatingZone]}
            {profile.heatingZone === 'whole-home' && (
              <>
                {' '}
                <span className="font-medium text-foreground">
                  Switching to one room is the highest-leverage change available and costs nothing.
                </span>
              </>
            )}
          </p>
        </div>

        {sources.some((s) => HEAT_SOURCES[s.type].fuel === 'wood') && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="wood-condition" className="text-xs">
              Your firewood
            </Label>
            <Select
              value={profile.woodCondition}
              onValueChange={(v) => void update({ woodCondition: v as WoodCondition })}
            >
              <SelectTrigger id="wood-condition" className="h-8 w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(WOOD_CONDITION_LABEL) as WoodCondition[]).map((w) => (
                  <SelectItem key={w} value={w}>{WOOD_CONDITION_LABEL[w]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Green wood is nearly half water by weight, and the fire spends its energy boiling that
              off rather than heating the room — roughly half the usable heat. It also deposits
              creosote, which is how chimney fires start.
            </p>
          </div>
        )}

        {sources.some((s) => HEAT_SOURCES[s.type].fuel === 'natural-gas') && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border bg-surface p-3">
            <input
              type="checkbox"
              checked={profile.pipedGasAvailable}
              onChange={(e) => void update({ pipedGasAvailable: e.target.checked })}
              className="mt-0.5 size-3.5 accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-medium">Assume piped gas keeps flowing</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                Gas is a separate utility and normally survives a power outage, so this is usually
                right. Uncheck it if you are planning for an earthquake or anything that would
                trigger a shutoff.
              </span>
            </span>
          </label>
        )}
      </div>

      <Summary offGridLabels={offGrid.map((s) => s.spec.label)} total={sources.length} />

      {risks.length > 0 && (
        <ul className="flex flex-col gap-2 border-t pt-4">
          {risks.map((risk) => (
            <li
              key={risk.title}
              className={cn(
                'flex items-start gap-2 rounded-md border p-3 text-[11px] leading-relaxed',
                risk.severity === 'critical'
                  ? 'border-critical/30 bg-critical/5'
                  : risk.severity === 'high'
                    ? 'border-high/30 bg-high/5'
                    : 'border-elevated/30 bg-elevated/5',
              )}
            >
              <AlertTriangle
                className={cn(
                  'mt-0.5 size-3.5 shrink-0',
                  risk.severity === 'critical'
                    ? 'text-critical'
                    : risk.severity === 'high'
                      ? 'text-high'
                      : 'text-elevated',
                )}
                aria-hidden="true"
              />
              <span>
                <span className="font-semibold text-foreground">{risk.title}. </span>
                <span className="text-muted-foreground">{risk.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Summary({ offGridLabels, total }: { offGridLabels: string[]; total: number }) {
  if (total === 0) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-elevated/30 bg-elevated/5 p-3 text-[11px] leading-relaxed">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-elevated" aria-hidden="true" />
        <span className="text-muted-foreground">
          No heat sources selected yet. Heating cannot be assessed until at least one is recorded.
        </span>
      </p>
    )
  }

  if (offGridLabels.length === 0) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 text-[11px] leading-relaxed">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
        <span>
          <span className="font-semibold text-critical">No heat without the grid. </span>
          <span className="text-muted-foreground">
            Everything you have needs more electricity than your backup can supply. In a winter
            outage this is the most serious gap a household can have — a wood stove or an
            indoor-rated propane heater changes the picture completely.
          </span>
        </span>
      </p>
    )
  }

  return (
    <p className="flex items-start gap-2 rounded-md border border-normal/30 bg-normal/5 p-3 text-[11px] leading-relaxed">
      <Flame className="mt-0.5 size-3.5 shrink-0 text-normal" aria-hidden="true" />
      <span className="text-muted-foreground">
        <span className="font-semibold text-foreground">
          Heat without the grid: {offGridLabels.join(', ')}.{' '}
        </span>
        Endurance will be calculated from the fuel you have stored for{' '}
        {offGridLabels.length === 1 ? 'it' : 'these'}.
      </span>
    </p>
  )
}
