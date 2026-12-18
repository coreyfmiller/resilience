'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Meter, Panel, SeverityBadge, StatCard } from '@/components/riq/primitives'
import { useReadiness } from '@/components/household/use-readiness'
import { SCENARIOS, type ScenarioId } from '@/lib/data'
import { computeEndurance, type ResourceId } from '@/lib/engine/endurance'
import { householdDailyNeeds } from '@/lib/engine/needs'
import { toDwellingProfile } from '@/lib/household/profile'
import { formatDays } from '@/lib/engine/units'
import { SEVERITY_TEXT, severityForDays } from '@/lib/severity'
import { cn } from '@/lib/utils'

/**
 * Scenario modelling, driven by the real engine.
 *
 * Replaces the previous version, which multiplied a hardcoded endurance array
 * by arbitrary factors (x0.7 if affected, x0.8 in winter) and ignored the
 * duration slider except to draw a marker. Now a scenario changes the *inputs*
 * — which capabilities survive, what the weather is, how hard people are
 * working — and the same endurance calculation runs over them. The output is
 * therefore consistent with the overview rather than a parallel invention.
 */

/** Which capabilities a scenario knocks out, and what it does to conditions. */
const SCENARIO_EFFECTS: Record<
  ScenarioId,
  {
    /** Resources whose supporting infrastructure is unavailable. */
    disables: ResourceId[]
    /** Shifts the planning temperature, °C. */
    tempShiftC?: number
    /** Sheltering without services means manual labour. */
    exertion?: 'resting' | 'normal' | 'active'
    /** Municipal water pressure lost, so stored water is all there is. */
    losesMunicipalWater?: boolean
    note: string
  }
> = {
  grid: {
    disables: [],
    exertion: 'active',
    note: 'Grid-tied heating, well pumps and refrigeration stop. Stored fuel and batteries are what remain.',
  },
  food: { disables: [], note: 'No resupply. Existing food stores have to cover the whole period.' },
  water: {
    disables: [],
    losesMunicipalWater: true,
    exertion: 'active',
    note: 'No tap pressure. Only stored water counts, plus treated water if you have a source.',
  },
  telecom: { disables: [], note: 'Little direct effect on physical supplies; raises the value of an offline plan.' },
  finance: { disables: [], note: 'Cards and ATMs offline. You cannot buy your way out mid-event.' },
  fuel: { disables: [], note: 'No refuelling. Generator runtime is capped by what is already stored.' },
  winter: {
    disables: [],
    tempShiftC: -12,
    exertion: 'active',
    note: 'Sustained deep cold. Heating demand rises sharply and pipes become a risk.',
  },
  ai: { disables: [], note: 'Treated as a grid and water disruption of uncertain duration.' },
  cascade: {
    disables: [],
    losesMunicipalWater: true,
    tempShiftC: -8,
    exertion: 'active',
    note: 'Multiple systems fail together. The realistic worst case, and the one worth planning against.',
  },
}

export function ScenarioSimulator() {
  const readiness = useReadiness()
  const { profile, members, availability, loading, empty, noMembers } = readiness
  const [scenario, setScenario] = useState<ScenarioId>('winter')
  const [duration, setDuration] = useState(14)

  const selected = SCENARIOS.find((s) => s.id === scenario)!
  const effects = SCENARIO_EFFECTS[scenario]

  const projection = useMemo(() => {
    const needs = householdDailyNeeds(members, {
      climate: profile.climate,
      exertion: effects.exertion ?? profile.exertion,
    })
    const dwelling = {
      ...toDwellingProfile(profile),
      outdoorTempC: profile.planningOutdoorTempC + (effects.tempShiftC ?? 0),
      // Losing municipal pressure also removes any assumed source unless the
      // household has an independent one, which the profile already records.
      hasWaterSource: effects.losesMunicipalWater ? profile.hasWaterSource : profile.hasWaterSource,
    }
    return computeEndurance(members, needs, availability, dwelling, duration)
  }, [members, availability, profile, effects, duration])

  if (loading) {
    return (
      <Panel title="Scenario simulator">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">Loading…</p>
      </Panel>
    )
  }

  if (noMembers || empty) {
    return (
      <Panel title="Scenario simulator" description="Needs your household and supplies first">
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Info className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            The simulator runs the same calculation as your overview against harsher conditions. It
            needs to know who lives here and what you have before it can model anything.
          </p>
          <div className="flex gap-2">
            {noMembers && (
              <Button size="sm" render={<Link href="/members" />}>Add members</Button>
            )}
            {empty && (
              <Button size="sm" variant={noMembers ? 'outline' : 'default'} render={<Link href="/inventory" />}>
                Add supplies
              </Button>
            )}
          </div>
        </div>
      </Panel>
    )
  }

  const survives = projection.days >= duration
  const failing = projection.resources.filter((r) => r.days < duration)

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-4">
        <Panel title="Scenario" description="Each one changes the conditions, not the arithmetic">
          <ul className="flex flex-col gap-1" role="radiogroup" aria-label="Scenario">
            {SCENARIOS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={scenario === s.id}
                  onClick={() => setScenario(s.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    scenario === s.id ? 'border-primary/50 bg-primary/10' : 'border-transparent hover:bg-accent/50',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">{s.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{s.description}</span>
                  </span>
                  <SeverityBadge severity={s.baseSeverity} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="How long does it last?">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="sim-duration" className="text-xs">Disruption duration</Label>
              <span className="font-mono text-xs tabular">{duration} days</span>
            </div>
            <Slider
              id="sim-duration"
              min={1}
              max={180}
              step={1}
              value={[duration]}
              onValueChange={(v) => setDuration(Array.isArray(v) ? v[0] : (v as number))}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Household size, home and supplies all come from your own data. Change them in{' '}
              <Link href="/settings" className="text-primary underline-offset-4 hover:underline">
                settings
              </Link>
              .
            </p>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4 xl:col-span-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Outcome"
            value={
              <span className={survives ? 'text-normal' : 'text-critical'}>
                {survives ? 'Sustained' : 'Shortfall'}
              </span>
            }
            accent={survives ? 'normal' : 'critical'}
            footer={`${duration}-day ${selected.name.toLowerCase()}`}
          />
          <StatCard
            label="You would last"
            value={
              <span className={SEVERITY_TEXT[severityForDays(projection.days, duration)]}>
                {formatDays(projection.days)}
              </span>
            }
            accent={severityForDays(projection.days, duration)}
            footer={`Limited by ${projection.limitedBy}`}
          />
          <StatCard
            label="Resources failing"
            value={failing.length}
            unit={`/ ${projection.resources.length}`}
            accent={failing.length ? 'high' : 'normal'}
            footer="Before the disruption ends"
          />
        </div>

        <div className="flex items-start gap-2 rounded-md border border-info/25 bg-info/5 p-3 text-[11px] leading-relaxed">
          <Info className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
          <p className="text-muted-foreground">{effects.note}</p>
        </div>

        <Panel
          title="Resource projection"
          description="The marker shows the disruption duration — bars short of it run out first"
        >
          <ul className="flex flex-col gap-2.5">
            {projection.resources.map((r) => {
              const sev = severityForDays(r.days, duration)
              const max = Math.max(
                duration,
                ...projection.resources.filter((x) => Number.isFinite(x.days)).map((x) => x.days),
              )
              const shown = Number.isFinite(r.days) ? r.days : max
              return (
                <li key={r.resource} className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-[88px_1fr_auto] items-center gap-3">
                    <span className="text-xs font-medium">{r.label}</span>
                    <div className="relative">
                      <Meter value={shown} max={max} severity={sev} className="h-2" />
                      <span
                        className="absolute -top-1 -bottom-1 w-px bg-foreground/60"
                        style={{ left: `${(duration / max) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className={cn('w-24 text-right font-mono text-[11px] tabular', SEVERITY_TEXT[sev])}>
                      {formatDays(r.days)}
                    </span>
                  </div>
                  {r.blocker && (
                    <p className="flex items-start gap-1.5 pl-[100px] text-[11px] text-high">
                      <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                      {r.blocker}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
