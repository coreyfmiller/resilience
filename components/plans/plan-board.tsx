'use client'

import Link from 'next/link'
import { AlertTriangle, ArrowRight, Check, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel, SeverityBadge, StatCard } from '@/components/riq/primitives'
import { useReadiness } from '@/components/household/use-readiness'
import { strategyGapFor } from '@/lib/engine/endurance'
import { TARGET_TIERS } from '@/lib/engine/targets'
import { formatDays } from '@/lib/engine/units'
import { severityForDays } from '@/lib/severity'
import { cn } from '@/lib/utils'

/**
 * What to fix, derived from real shortfalls.
 *
 * The previous version showed fourteen invented tasks assigned to people who do
 * not exist. These come from the engine: every resource below target, ordered
 * by urgency, with the honest answer when buying more is not the fix.
 *
 * Costed, ranked purchase recommendations are the next layer; this already
 * answers "what is wrong and in what order" from the household's own data.
 */
export function PlanBoard() {
  const { endurance, score, profile, loading, empty, noMembers, tiers, nextTier } = useReadiness()

  if (loading) {
    return (
      <Panel title="Plan">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">Loading…</p>
      </Panel>
    )
  }

  if (noMembers || empty) {
    return (
      <Panel title="Plan" description="Built from your actual gaps">
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Info className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            Your plan is generated from what is actually missing, so it needs your household and
            supplies first. No generic checklist — it will only ever list things that are genuinely
            short for you.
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

  const shortfalls = endurance.resources.filter((r) => r.days < profile.targetDays)
  const blockers = endurance.resources.filter((r) => r.blocker)
  const reachedCount = tiers.filter((t) => t.met).length

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Gaps to close"
          value={shortfalls.length}
          accent={shortfalls.length ? 'high' : 'normal'}
          footer={`For ${formatDays(profile.targetDays)}`}
        />
        <StatCard
          label="Blocking problems"
          value={blockers.length}
          accent={blockers.length ? 'critical' : 'normal'}
          footer="Supplies you cannot use"
        />
        <StatCard
          label="Levels reached"
          value={reachedCount}
          unit={`/ ${TARGET_TIERS.length}`}
          accent={reachedCount ? 'info' : 'elevated'}
          footer={nextTier ? `Next: ${nextTier.label}` : 'All reached'}
        />
        <StatCard
          label="Score"
          value={score.score}
          unit="/100"
          accent={score.score >= 70 ? 'normal' : score.score >= 40 ? 'elevated' : 'critical'}
          footer="Against your target"
        />
      </div>

      {blockers.length > 0 && (
        <Panel
          title="Fix these first"
          description="Supplies you already own that cannot currently be used — usually the cheapest wins"
        >
          <ul className="flex flex-col gap-2">
            {blockers.map((r) => (
              <li
                key={r.resource}
                className="flex items-start gap-2.5 rounded-md border border-critical/30 bg-critical/5 p-3"
              >
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-xs font-semibold">{r.label}</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">{r.blocker}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel
        title="Gaps against your target"
        description={`Ordered by urgency — what runs out soonest, weighted by how fast it hurts`}
      >
        {shortfalls.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Check className="size-5 text-normal" aria-hidden="true" />
            <p className="text-xs font-semibold">Every resource meets your {formatDays(profile.targetDays)} target.</p>
            {nextTier && (
              <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                Consider raising your target to {nextTier.label} — {nextTier.rationale.toLowerCase()}
              </p>
            )}
          </div>
        ) : (
          <ol className="flex flex-col gap-2">
            {shortfalls.map((r, i) => {
              const sev = severityForDays(r.days, profile.targetDays)
              const gap = strategyGapFor(r, profile.targetDays)
              const short = Number.isFinite(r.days)
                ? Math.max(0, Math.round(profile.targetDays - r.days))
                : 0
              return (
                <li key={r.resource} className="flex gap-3 rounded-md border bg-surface p-3">
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-sm font-mono text-[10px] font-bold text-background tabular',
                      sev === 'critical' ? 'bg-critical' : sev === 'high' ? 'bg-high' : 'bg-elevated',
                    )}
                    aria-label={`Priority ${i + 1}`}
                  >
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-xs font-semibold">
                        {r.label} — {short} more day{short === 1 ? '' : 's'} needed
                      </h3>
                      <SeverityBadge severity={sev} />
                    </div>
                    <p className="font-mono text-[10px] text-muted-foreground">{r.basis}</p>
                    {!gap.reachableByStorage && gap.advice ? (
                      <p className="mt-0.5 rounded-sm border border-info/25 bg-info/5 p-2 text-[11px] leading-relaxed text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          Buying more will not close this.{' '}
                        </span>
                        {gap.advice.beyond}
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        Reachable by adding supplies.{' '}
                        <Link href="/inventory" className="text-primary underline-offset-4 hover:underline">
                          Add to inventory
                        </Link>
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </Panel>

      <Panel title="Levels" description="Each is a different undertaking, not just more of the same">
        <ul className="flex flex-col gap-1.5">
          {tiers.map(({ tier, met }) => (
            <li
              key={tier.id}
              className={cn(
                'flex items-center gap-3 rounded-md border px-3 py-2',
                met ? 'border-normal/40 bg-normal/5' : 'bg-surface',
              )}
            >
              <span
                className={cn(
                  'flex size-4 shrink-0 items-center justify-center rounded-full',
                  met ? 'bg-normal' : 'bg-muted',
                )}
                aria-hidden="true"
              >
                {met && <Check className="size-2.5 text-background" />}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-medium">{tier.name}</span>
              <span className="font-mono text-[10px] text-muted-foreground tabular">{tier.label}</span>
              {!met && tier.id === nextTier?.id && (
                <ArrowRight className="size-3 text-primary" aria-hidden="true" />
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
