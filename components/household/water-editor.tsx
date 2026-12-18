'use client'

import { AlertTriangle, Check, Droplets, Info, Snowflake } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useProfile } from '@/components/household/profile-store'
import { useMembers } from '@/components/household/members-store'
import {
  HIDDEN_RESERVES,
  STORAGE_LOCATION_LABEL,
  TREATMENTS,
  coversPathogens,
  freezeRisk,
  hiddenReserveLitres,
  treatmentGaps,
  uncoveredContaminants,
  CONTAMINANT_LABEL,
  type StorageLocation,
  type TreatmentMethod,
} from '@/lib/household/water'
import { hasNoOffGridHeat } from '@/lib/household/heating'
import { householdDailyNeeds } from '@/lib/engine/needs'
import { round } from '@/lib/engine/units'
import { cn } from '@/lib/utils'

const METHOD_ORDER: TreatmentMethod[] = [
  'boiling',
  'filter-microbial',
  'purifier',
  'chlorine-dioxide',
  'bleach',
  'uv',
  'distillation',
  'reverse-osmosis',
]

export function WaterEditor() {
  const { profile, update } = useProfile()
  const { members } = useMembers()
  const needs = householdDailyNeeds(members, {
    climate: profile.climate,
    exertion: profile.exertion,
  })
  const perDay = Math.max(needs.totalWaterL, 0.01)

  const building = hiddenReserveLitres({ waterHeaterLitres: profile.waterHeaterLitres })
  const extraDays = round(building.litres / perDay, 1)

  const noOffGridHeat = hasNoOffGridHeat(profile.heatSources, {
    backupPowerKw: profile.backupPowerKw,
    outdoorTempC: profile.planningOutdoorTempC,
    pipedGasAvailable: profile.pipedGasAvailable,
  })
  const freeze = freezeRisk(
    profile.waterStorageLocation,
    profile.planningOutdoorTempC,
    !noOffGridHeat,
  )

  const gaps = treatmentGaps(profile.treatmentMethods)
  const uncovered = uncoveredContaminants(profile.treatmentMethods)

  function toggleMethod(method: TreatmentMethod) {
    const has = profile.treatmentMethods.includes(method)
    void update({
      treatmentMethods: has
        ? profile.treatmentMethods.filter((m) => m !== method)
        : [...profile.treatmentMethods, method],
    })
  }

  return (
    <div className="flex flex-col gap-5">
      {/* The free unlock */}
      <div className="flex flex-col gap-3 rounded-md border border-normal/30 bg-normal/5 p-3">
        <div className="flex items-start gap-2">
          <Droplets className="mt-0.5 size-4 shrink-0 text-normal" aria-hidden="true" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-xs font-semibold">
              Your home already holds about {building.litres} L of drinkable water
            </p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Roughly {extraDays} more days for your household, at no cost. Most people have no idea
              it is there. It only counts toward your figures once you know how to get it out safely.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="wh-litres" className="text-xs">Water heater tank (L)</Label>
            <Input
              id="wh-litres"
              type="number"
              min={0}
              step={10}
              value={profile.waterHeaterLitres}
              onChange={(e) => void update({ waterHeaterLitres: Number(e.target.value) || 0 })}
              className="h-8 text-xs"
            />
            <p className="text-[10px] text-muted-foreground">
              A 40–50 US gallon tank is 150–190 L. Enter 0 if tankless.
            </p>
          </div>
        </div>

        <ul className="flex flex-col gap-2">
          {HIDDEN_RESERVES.map((reserve) => (
            <li key={reserve.id} className="rounded-sm border bg-surface p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">{reserve.label}</span>
                <span className="font-mono text-[10px] text-muted-foreground tabular">
                  ~{reserve.litres} L
                  {reserve.potable === 'with-treatment' && ' · treat first'}
                  {reserve.potable === 'non-potable' && ' · not for drinking'}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{reserve.howTo}</p>
              {reserve.caution && (
                <p className="mt-1 flex items-start gap-1.5 text-[11px] text-high">
                  <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                  {reserve.caution}
                </p>
              )}
            </li>
          ))}
        </ul>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-sm border bg-surface p-2.5">
          <input
            type="checkbox"
            checked={profile.canAccessBuildingWater}
            onChange={(e) => void update({ canAccessBuildingWater: e.target.checked })}
            className="mt-0.5 size-3.5 accent-primary"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-medium">
              I know how to drain these safely, and have containers ready
            </span>
            <span className="text-[11px] leading-relaxed text-muted-foreground">
              Only tick this if you have actually located the drain valve and the main shutoff.
              Counting water you cannot reach under pressure is worse than not counting it.
            </span>
          </span>
        </label>
      </div>

      {/* Freezing */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="water-loc" className="text-xs">Where is your stored water kept?</Label>
        <Select
          value={profile.waterStorageLocation}
          onValueChange={(v) => void update({ waterStorageLocation: v as StorageLocation })}
        >
          <SelectTrigger id="water-loc" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(STORAGE_LOCATION_LABEL) as StorageLocation[]).map((l) => (
              <SelectItem key={l} value={l}>{STORAGE_LOCATION_LABEL[l]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {freeze.severity !== 'none' && (
          <p
            className={cn(
              'flex items-start gap-1.5 rounded-sm border p-2 text-[11px] leading-relaxed',
              freeze.severity === 'critical'
                ? 'border-critical/30 bg-critical/5'
                : freeze.severity === 'high'
                  ? 'border-high/30 bg-high/5'
                  : 'border-elevated/30 bg-elevated/5',
            )}
          >
            <Snowflake
              className={cn(
                'mt-0.5 size-3 shrink-0',
                freeze.severity === 'critical'
                  ? 'text-critical'
                  : freeze.severity === 'high'
                    ? 'text-high'
                    : 'text-elevated',
              )}
              aria-hidden="true"
            />
            <span className="text-muted-foreground">{freeze.detail}</span>
          </p>
        )}
      </div>

      {/* Treatment */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium">How can you make water safe? Select all you have.</span>
        <ul className="flex flex-col gap-1.5">
          {METHOD_ORDER.map((method) => {
            const spec = TREATMENTS[method]
            const selected = profile.treatmentMethods.includes(method)
            return (
              <li key={method}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  onClick={() => toggleMethod(method)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-md border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    selected ? 'border-primary/40 bg-primary/5' : 'bg-surface hover:border-muted-foreground/30',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border',
                      selected ? 'border-primary bg-primary' : 'border-muted-foreground/40',
                    )}
                    aria-hidden="true"
                  >
                    {selected && <Check className="size-3 text-primary-foreground" />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-xs font-semibold">{spec.label}</span>
                    <span className="text-[11px] leading-relaxed text-muted-foreground">{spec.note}</span>
                    {spec.misses.length > 0 && (
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {spec.misses.map((m) => (
                          <span
                            key={m}
                            className="rounded-sm border border-high/25 bg-high/5 px-1 text-[10px] text-high"
                          >
                            misses {CONTAMINANT_LABEL[m].toLowerCase()}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Coverage summary */}
      {profile.treatmentMethods.length > 0 && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-md border p-3 text-[11px] leading-relaxed',
            coversPathogens(profile.treatmentMethods)
              ? 'border-normal/30 bg-normal/5'
              : 'border-high/30 bg-high/5',
          )}
        >
          {coversPathogens(profile.treatmentMethods) ? (
            <Check className="mt-0.5 size-3.5 shrink-0 text-normal" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-high" aria-hidden="true" />
          )}
          <span>
            <span className="font-semibold text-foreground">
              {coversPathogens(profile.treatmentMethods)
                ? 'Your combination covers every pathogen. '
                : 'Pathogen coverage is incomplete. '}
            </span>
            <span className="text-muted-foreground">
              {uncovered.length > 0
                ? `Still untreated: ${uncovered.map((c) => CONTAMINANT_LABEL[c].toLowerCase()).join(', ')}.`
                : 'Nothing is left untreated, including chemical contamination.'}
            </span>
          </span>
        </div>
      )}

      {gaps.map((gap) => (
        <p
          key={gap.title}
          className={cn(
            'flex items-start gap-2 rounded-md border p-3 text-[11px] leading-relaxed',
            gap.severity === 'critical'
              ? 'border-critical/30 bg-critical/5'
              : gap.severity === 'high'
                ? 'border-high/30 bg-high/5'
                : 'border-elevated/30 bg-elevated/5',
          )}
        >
          <Info
            className={cn(
              'mt-0.5 size-3.5 shrink-0',
              gap.severity === 'critical'
                ? 'text-critical'
                : gap.severity === 'high'
                  ? 'text-high'
                  : 'text-elevated',
            )}
            aria-hidden="true"
          />
          <span>
            <span className="font-semibold text-foreground">{gap.title}. </span>
            <span className="text-muted-foreground">{gap.detail}</span>
          </span>
        </p>
      ))}
    </div>
  )
}
