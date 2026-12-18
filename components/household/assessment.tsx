'use client'

import Link from 'next/link'
import { AlertTriangle, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Meter, Panel, SeverityBadge, StatCard } from '@/components/riq/primitives'
import { useReadiness } from '@/components/household/use-readiness'
import { RESOURCE_WEIGHT } from '@/lib/engine/score'
import { formatDays } from '@/lib/engine/units'
import { SEVERITY_TEXT, severityForDays } from '@/lib/severity'
import { cn } from '@/lib/utils'

/**
 * Where the household stands, resource by resource.
 *
 * The previous version asked a questionnaire whose answers fed nothing — the
 * "Recalculate score" button had no handler — and displayed category scores
 * from a hardcoded array. Self-reported answers are also the weakest possible
 * input: asking "do you have enough water?" is strictly worse than counting the
 * litres already in the inventory.
 */
export function Assessment() {
  const { score, endurance, profile, loading, empty, noMembers, unclassified } = useReadiness()

  if (loading) {
    return (
      <Panel title="Assessment">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">Loading…</p>
      </Panel>
    )
  }

  if (noMembers || empty) {
    return (
      <Panel title="Assessment" description="Measured from your household, not a questionnaire">
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Info className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            This page scores what you actually hold against your target. Counting the litres in your
            inventory beats asking you whether you think you have enough.
          </p>
          <div className="flex gap-2">
            {noMembers && <Button size="sm" render={<Link href="/members" />}>Add members</Button>}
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

  const applicable = score.resources.filter((r) => r.applicable)
  const met = applicable.filter((r) => r.coverage >= 1)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Score"
          value={score.score}
          unit="/100"
          accent={score.score >= 70 ? 'normal' : score.score >= 40 ? 'elevated' : 'critical'}
          footer={`Against ${formatDays(profile.targetDays)}`}
        />
        <StatCard
          label="Resources met"
          value={met.length}
          unit={`/ ${applicable.length}`}
          accent={met.length === applicable.length ? 'normal' : 'elevated'}
          footer="At or above target"
        />
        <StatCard
          label="Weakest"
          value={score.resources[0]?.label ?? '—'}
          accent="high"
          footer={score.resources[0] ? formatDays(score.resources[0].days) : ''}
        />
        <StatCard
          label="Readiness level"
          value={endurance.days <= 0 ? 'None' : score.achievedTier.label}
          accent={endurance.days <= 0 ? 'critical' : 'info'}
          footer={score.achievedTier.name}
        />
      </div>

      {score.cappedReason && (
        <div className="flex items-start gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
          <p className="leading-relaxed">{score.cappedReason}</p>
        </div>
      )}

      <Panel
        title="Coverage by resource"
        description="Each bar is how much of your target that resource covers. Weights reflect how quickly the failure harms people."
      >
        <ul className="flex flex-col gap-2.5">
          {score.resources.map((r) => {
            const sev = severityForDays(r.days, profile.targetDays)
            return (
              <li key={r.resource} className="flex flex-col gap-1.5 rounded-md border bg-surface p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    {r.label}
                    {r.applicable ? (
                      <SeverityBadge severity={sev} />
                    ) : (
                      <span className="rounded-sm border px-1.5 text-[10px] text-muted-foreground">
                        Not applicable
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-3 font-mono text-[11px] tabular">
                    <span className="text-muted-foreground">weight {RESOURCE_WEIGHT[r.resource]}</span>
                    <span className={cn(r.applicable ? SEVERITY_TEXT[sev] : 'text-muted-foreground')}>
                      {r.applicable ? `${r.percent}%` : '—'}
                    </span>
                  </span>
                </div>
                {r.applicable && <Meter value={r.percent} severity={sev} />}
                <p className="text-[11px] text-muted-foreground">
                  {r.applicable
                    ? r.shortfallDays > 0
                      ? `${formatDays(r.days)} of supply — ${r.shortfallDays} days short of your ${formatDays(profile.targetDays)} target.`
                      : `${formatDays(r.days)} of supply — target met.`
                    : 'This resource does not constrain your household, so it neither earns nor costs points.'}
                </p>
              </li>
            )
          })}
        </ul>
      </Panel>

      {unclassified.length > 0 && (
        <Panel title="Not counted" description="Tracked, but with no measured yield">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {unclassified.length} item{unclassified.length === 1 ? '' : 's'} in your inventory
            {unclassified.length === 1 ? ' has' : ' have'} no yield set, so{' '}
            {unclassified.length === 1 ? 'it does' : 'they do'} not affect the figures above.
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {unclassified.map((u) => (
              <li key={u.id} className="rounded-sm border bg-surface px-1.5 py-0.5 text-[11px]">
                {u.name || 'Unnamed item'}
              </li>
            ))}
          </ul>
          <Button size="sm" variant="outline" className="mt-3" render={<Link href="/inventory" />}>
            Review inventory
          </Button>
        </Panel>
      )}
    </div>
  )
}
