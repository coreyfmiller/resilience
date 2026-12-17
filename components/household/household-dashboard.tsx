'use client'

import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Home, Target, Users } from 'lucide-react'
import { HOUSEHOLD, PLAN_MILESTONES, PREPAREDNESS_RADAR, PREPAREDNESS_TARGETS, RESOURCE_ENDURANCE, SCORE_HISTORY } from '@/lib/data'
import { severityForDays, SEVERITY_TEXT } from '@/lib/severity'
import { Meter, Panel, Segmented, SeverityBadge, StatCard, Trend } from '@/components/riq/primitives'
import { EnduranceChart, PreparednessRadar, axisTick, tooltipStyle } from '@/components/charts/preparedness-charts'
import { PriorityActions } from '@/components/household/priority-actions'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { useMembers } from '@/components/household/members-store'
import { describeComposition } from '@/lib/members'

type TargetValue = (typeof PREPAREDNESS_TARGETS)[number]['value']

export function HouseholdDashboard() {
  const { members } = useMembers()
  const [target, setTarget] = useState<TargetValue>('30d')
  const targetDays = PREPAREDNESS_TARGETS.find((t) => t.value === target)!.days
  const limiting = RESOURCE_ENDURANCE.reduce((a, b) => (a.days < b.days ? a : b))
  const endurance = limiting.days
  const coverage = Math.min(100, Math.round((endurance / targetDays) * 100))
  const gaps = RESOURCE_ENDURANCE.filter((r) => r.days < targetDays)
  const enduranceSeverity = severityForDays(endurance, targetDays)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-md border bg-card p-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <Home className="size-3.5 text-primary" aria-hidden="true" /> {HOUSEHOLD.name}
          </span>
          <Link
            href="/members"
            className="flex items-center gap-1.5 rounded-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Users className="size-3.5" aria-hidden="true" /> {describeComposition(members) || 'Add family members'}
          </Link>
          <span className="text-muted-foreground">{HOUSEHOLD.dwelling}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Target className="size-3.5" aria-hidden="true" /> Target
          </span>
          <Segmented
            label="Preparedness target"
            value={target}
            onChange={setTarget}
            options={PREPAREDNESS_TARGETS.map((t) => ({ value: t.value, label: t.label.replace(' hours', 'h').replace(' days', 'd') }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Overall preparedness"
          value={HOUSEHOLD.score}
          unit="/100"
          accent="primary"
          footer={
            <>
              <Trend value={5} suffix=" pts" /> vs. last month
            </>
          }
        />
        <StatCard
          label="Selected target"
          value={PREPAREDNESS_TARGETS.find((t) => t.value === target)!.label}
          accent="info"
          footer={<span>{gaps.length} resources below target</span>}
        />
        <StatCard
          label="Estimated endurance"
          value={<span className={SEVERITY_TEXT[enduranceSeverity]}>{endurance}</span>}
          unit="days"
          accent={enduranceSeverity}
          footer={<span>Limited by {limiting.resource.toLowerCase()}</span>}
        />
        <StatCard
          label="Target coverage"
          value={coverage}
          unit="%"
          accent={enduranceSeverity}
          footer={<Meter value={coverage} severity={enduranceSeverity} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <Panel title="Resource Availability" description={`Days of supply vs. ${targetDays}-day target`} className="xl:col-span-5">
          <EnduranceChart height={300} target={targetDays} />
        </Panel>
        <Panel title="Preparedness Profile" description="Score by category" className="xl:col-span-4">
          <PreparednessRadar height={300} />
        </Panel>
        <Panel title="Critical Vulnerabilities" description="Resources furthest from target" className="lg:col-span-2 xl:col-span-3">
          <ul className="flex flex-col gap-2">
            {[...PREPAREDNESS_RADAR]
              .sort((a, b) => a.score - a.target - (b.score - b.target))
              .slice(0, 5)
              .map((r) => {
                const gap = r.target - r.score
                const sev = gap >= 35 ? 'critical' : gap >= 25 ? 'high' : gap >= 15 ? 'elevated' : 'normal'
                return (
                  <li key={r.area} className="flex flex-col gap-1.5 rounded-md border bg-surface p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{r.area}</span>
                      <SeverityBadge severity={sev} />
                    </div>
                    <Meter value={r.score} severity={sev} />
                    <p className="font-mono text-[10px] text-muted-foreground tabular">
                      {r.score} / {r.target} target · gap {gap}
                    </p>
                  </li>
                )
              })}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel title="Preparedness Progress" description="Score trend and milestone completion" className="xl:col-span-6">
          <div style={{ height: 180 }} role="img" aria-label="Preparedness score rising from 41 in July to 68 in December">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SCORE_HISTORY} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--border)' }} />
                <Area type="monotone" dataKey="score" name="Score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.15} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PLAN_MILESTONES.map((m) => (
              <li key={m.id} className="flex flex-col gap-1.5 rounded-md border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium">{m.name}</span>
                  <span className={cn('font-mono text-[11px] tabular', m.progress === 100 ? 'text-normal' : 'text-muted-foreground')}>
                    {m.progress}%
                  </span>
                </div>
                <Meter value={m.progress} severity={m.progress === 100 ? 'normal' : undefined} />
                <span className="text-[10px] text-muted-foreground">{m.due}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Recommended Next Actions" description="Ranked by endurance gained per dollar" className="xl:col-span-6">
          <PriorityActions />
        </Panel>
      </div>
    </div>
  )
}
