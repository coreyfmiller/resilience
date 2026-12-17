'use client'

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { RESOURCE_ENDURANCE, SCENARIOS, SCENARIO_COMPARISON, type ScenarioId } from '@/lib/data'
import { severityForDays, SEVERITY_TEXT } from '@/lib/severity'
import { Meter, Panel, Segmented, SeverityBadge, StatCard } from '@/components/riq/primitives'
import { axisTick, tooltipStyle } from '@/components/charts/preparedness-charts'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const RESOURCE_MAP: Record<string, string> = { Electricity: 'Power', Comms: 'Comms', Transport: 'Fuel', Finance: 'Food' }

export function ScenarioSimulator() {
  const [scenario, setScenario] = useState<ScenarioId>('winter')
  const [duration, setDuration] = useState(14)
  const [season, setSeason] = useState<'winter' | 'summer'>('winter')
  const [members, setMembers] = useState(4)

  const s = SCENARIOS.find((x) => x.id === scenario)!

  const projection = useMemo(() => {
    const affected = new Set(s.affects.map((a) => RESOURCE_MAP[a] ?? a))
    const memberFactor = 4 / members
    return RESOURCE_ENDURANCE.map((r) => {
      let days = r.days * memberFactor
      if (affected.has(r.resource)) days *= 0.7
      if (season === 'winter' && (r.resource === 'Heating' || r.resource === 'Power' || r.resource === 'Fuel')) days *= 0.8
      days = Math.round(days * 10) / 10
      return { ...r, projected: days, shortfall: Math.max(0, duration - days), affected: affected.has(r.resource) }
    }).sort((a, b) => a.projected - b.projected)
  }, [s, duration, season, members])

  const limiting = projection[0]
  const survives = limiting.projected >= duration
  const failing = projection.filter((p) => p.projected < duration)

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-4">
        <Panel title="Scenario" description="Select a disruption to model">
          <ul className="flex flex-col gap-1" role="radiogroup" aria-label="Scenario">
            {SCENARIOS.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={scenario === x.id}
                  onClick={() => setScenario(x.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    scenario === x.id ? 'border-primary/50 bg-primary/10' : 'border-transparent hover:bg-accent/50',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">{x.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{x.description}</span>
                  </span>
                  <SeverityBadge severity={x.baseSeverity} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Parameters">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="sim-duration" className="text-xs">Disruption duration</Label>
                <span className="font-mono text-xs tabular">{duration} days</span>
              </div>
              <Slider id="sim-duration" min={1} max={90} step={1} value={[duration]} onValueChange={(v) => setDuration(Array.isArray(v) ? v[0] : (v as number))} />
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="sim-members" className="text-xs">Household members</Label>
                <span className="font-mono text-xs tabular">{members}</span>
              </div>
              <Slider id="sim-members" min={1} max={8} step={1} value={[members]} onValueChange={(v) => setMembers(Array.isArray(v) ? v[0] : (v as number))} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Season</span>
              <Segmented
                label="Season"
                value={season}
                onChange={setSeason}
                options={[
                  { value: 'winter', label: 'Winter' },
                  { value: 'summer', label: 'Summer' },
                ]}
              />
            </div>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4 xl:col-span-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Outcome"
            value={<span className={survives ? 'text-normal' : 'text-critical'}>{survives ? 'Sustained' : 'Shortfall'}</span>}
            accent={survives ? 'normal' : 'critical'}
            footer={`${duration}-day ${s.name.toLowerCase()}`}
          />
          <StatCard
            label="Projected endurance"
            value={<span className={SEVERITY_TEXT[severityForDays(limiting.projected, duration)]}>{limiting.projected}</span>}
            unit="days"
            accent={severityForDays(limiting.projected, duration)}
            footer={`Limited by ${limiting.resource.toLowerCase()}`}
          />
          <StatCard label="Resources failing" value={failing.length} unit={`/ ${projection.length}`} accent={failing.length ? 'high' : 'normal'} footer="Before scenario ends" />
        </div>

        <Panel title="Resource Projection" description="Projected days of supply under this scenario · bar marks the disruption duration">
          <ul className="flex flex-col gap-2.5">
            {projection.map((p) => {
              const sev = severityForDays(p.projected, duration)
              const max = Math.max(duration, ...projection.map((x) => x.projected))
              return (
                <li key={p.resource} className="grid grid-cols-[88px_1fr_auto] items-center gap-3">
                  <span className="flex items-center gap-1.5 text-xs font-medium">
                    {p.resource}
                    {p.affected && <span className="size-1.5 rounded-full bg-high" aria-label="directly affected" />}
                  </span>
                  <div className="relative">
                    <Meter value={p.projected} max={max} severity={sev} className="h-2" />
                    <span
                      className="absolute -top-1 -bottom-1 w-px bg-foreground/60"
                      style={{ left: `${(duration / max) * 100}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className={cn('w-24 text-right font-mono text-[11px] tabular', SEVERITY_TEXT[sev])}>
                    {p.projected}d{p.shortfall > 0 && ` · −${Math.round(p.shortfall)}`}
                  </span>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Scenario Comparison" description="% of need met at 7, 30 and 90 days · cascading failure">
          <div style={{ height: 260 }} role="img" aria-label="Grouped bar chart comparing percent of need met at 7, 30 and 90 days per resource">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SCENARIO_COMPARISON} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="resource" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--accent)', opacity: 0.4 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="d7" name="7 days" fill="var(--status-normal)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="d30" name="30 days" fill="var(--status-elevated)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="d90" name="90 days" fill="var(--status-critical)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  )
}
