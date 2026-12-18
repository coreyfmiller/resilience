'use client'

import Link from 'next/link'
import { AlertTriangle, ArrowRight, Gift, Home, Info, Target, Users } from 'lucide-react'
import { Meter, Panel, SeverityBadge, StatCard, Segmented } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { useReadiness } from '@/components/household/use-readiness'
import { useProfile } from '@/components/household/profile-store'
import { Onboarding } from '@/components/onboarding/onboarding'
import { describeComposition } from '@/lib/members'
import { TARGET_TIERS } from '@/lib/engine/targets'
import { strategyGapFor } from '@/lib/engine/endurance'
import { formatDays } from '@/lib/engine/units'
import { SEVERITY_TEXT, severityForDays } from '@/lib/severity'
import { cn } from '@/lib/utils'

export function HouseholdDashboard() {
  const readiness = useReadiness()
  const { setTargetDays } = useProfile()
  const { profile, endurance, score, needs, loading, empty, noMembers, nextTier } = readiness

  if (loading) {
    return (
      <Panel title="Readiness">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">
          Loading your household…
        </p>
      </Panel>
    )
  }

  // First run, or setup never finished. Nothing here is meaningful without
  // knowing who lives in the household.
  if (!profile.onboardingComplete) {
    return <Onboarding />
  }

  if (noMembers || empty) {
    return <GettingStarted noMembers={noMembers} empty={empty} />
  }

  const targetDays = profile.targetDays
  const enduranceSeverity = severityForDays(endurance.days, targetDays)

  return (
    <div className="flex flex-col gap-4">
      {/* Household strip */}
      <div className="flex flex-col gap-3 rounded-md border bg-card p-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <Home className="size-3.5 text-primary" aria-hidden="true" /> {profile.name}
          </span>
          <Link
            href="/members"
            className="flex items-center gap-1.5 rounded-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Users className="size-3.5" aria-hidden="true" />
            {describeComposition(readiness.members) || 'Add family members'}
          </Link>
          <span className="font-mono text-[11px] text-muted-foreground tabular">
            {needs.totalWaterL} L + {needs.kcal.toLocaleString()} kcal / day
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Target className="size-3.5" aria-hidden="true" /> Target
          </span>
          <Segmented
            label="Preparedness target"
            value={String(targetDays)}
            onChange={(v) => void setTargetDays(Number(v))}
            options={TARGET_TIERS.map((t) => ({ value: String(t.days), label: t.label }))}
          />
        </div>
      </div>

      {/* Headline */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Preparedness"
          value={score.score}
          unit="/100"
          accent={score.score >= 70 ? 'normal' : score.score >= 40 ? 'elevated' : 'critical'}
          footer={<span>Against {formatDays(targetDays)}</span>}
        />
        <StatCard
          label="You would last"
          value={<span className={SEVERITY_TEXT[enduranceSeverity]}>{formatDays(endurance.days)}</span>}
          accent={enduranceSeverity}
          footer={<span>Limited by {endurance.limitedBy}</span>}
        />
        <StatCard
          label="Readiness level"
          value={endurance.days <= 0 ? 'None' : score.achievedTier.label}
          accent={endurance.days <= 0 ? 'critical' : 'info'}
          footer={
            nextTier ? <span>Next: {nextTier.label}</span> : <span>Highest tier reached</span>
          }
        />
        <StatCard
          label="Resources short"
          value={endurance.shortfalls.length}
          unit={`/ ${endurance.resources.length}`}
          accent={endurance.shortfalls.length ? 'high' : 'normal'}
          footer={<span>Below the {formatDays(targetDays)} target</span>}
        />
      </div>

      {score.cappedReason && (
        <div className="flex items-start gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
          <p className="leading-relaxed">{score.cappedReason}</p>
        </div>
      )}

      {readiness.unclassified.length > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-elevated/30 bg-elevated/5 p-3 text-xs">
          <Info className="mt-0.5 size-3.5 shrink-0 text-elevated" aria-hidden="true" />
          <p className="leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">
              {readiness.unclassified.length} item
              {readiness.unclassified.length === 1 ? '' : 's'} not counted.{' '}
            </span>
            These are tracked but have no measured yield, so they do not affect the figures above.{' '}
            <Link href="/inventory" className="text-primary underline-offset-4 hover:underline">
              Review them
            </Link>
            .
          </p>
        </div>
      )}

      {/* Resource detail */}
      <Panel
        title="Where you stand"
        description={`Days of supply per resource against a ${formatDays(targetDays)} target`}
      >
        <ul className="flex flex-col gap-2.5">
          {endurance.resources.map((r) => {
            const sev = severityForDays(r.days, targetDays)
            const gap = strategyGapFor(r, targetDays)
            const pct = Number.isFinite(r.days)
              ? Math.min(100, (r.days / Math.max(1, targetDays)) * 100)
              : 100
            return (
              <li key={r.resource} className="flex flex-col gap-1.5 rounded-md border bg-surface p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    {r.label}
                    <SeverityBadge severity={sev} />
                  </span>
                  <span className={cn('font-mono text-[11px] tabular', SEVERITY_TEXT[sev])}>
                    {formatDays(r.days)}
                  </span>
                </div>
                <Meter value={pct} severity={sev} />
                <p className="font-mono text-[10px] text-muted-foreground">{r.basis}</p>
                {r.blocker && (
                  <p className="flex items-start gap-1.5 text-[11px] text-high">
                    <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                    {r.blocker}
                  </p>
                )}
                {r.opportunity && r.opportunity.extraDays >= 1 && (
                  <div className="mt-0.5 flex items-start gap-1.5 rounded-sm border border-normal/30 bg-normal/5 p-2 text-[11px] leading-relaxed">
                    <Gift className="mt-0.5 size-3 shrink-0 text-normal" aria-hidden="true" />
                    <span>
                      <span className="font-semibold text-foreground">
                        +{r.opportunity.extraDays} days available for free.{' '}
                      </span>
                      <span className="text-muted-foreground">{r.opportunity.detail} </span>
                      <Link
                        href="/settings"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        Learn how and claim it
                      </Link>
                    </span>
                  </div>
                )}
                {!gap.reachableByStorage && gap.advice && (
                  <p className="flex items-start gap-1.5 rounded-sm border border-info/25 bg-info/5 p-2 text-[11px] leading-relaxed text-muted-foreground">
                    <Info className="mt-0.5 size-3 shrink-0 text-info" aria-hidden="true" />
                    <span>
                      <span className="font-semibold text-foreground">
                        Storage alone will not reach {formatDays(targetDays)}.{' '}
                      </span>
                      {gap.advice.beyond}
                    </span>
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </Panel>

      {/* Tier ladder */}
      <Panel title="Readiness levels" description="What each level means and whether you have reached it">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {readiness.tiers.map(({ tier, met }) => (
            <li
              key={tier.id}
              className={cn(
                'flex flex-col gap-1 rounded-md border p-2.5',
                met ? 'border-normal/40 bg-normal/5' : 'bg-surface',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{tier.name}</span>
                <span
                  className={cn(
                    'font-mono text-[10px] tabular',
                    met ? 'text-normal' : 'text-muted-foreground',
                  )}
                >
                  {met ? 'Reached' : tier.label}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">{tier.rationale}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

function GettingStarted({ noMembers, empty }: { noMembers: boolean; empty: boolean }) {
  const steps = [
    {
      done: !noMembers,
      title: 'Add who lives here',
      detail:
        'Water and calorie needs are driven by age and role. Four adults need very different amounts from two adults, a child and a dog.',
      href: '/members',
      cta: 'Add members',
    },
    {
      done: !empty,
      title: 'Record what you have',
      detail:
        'Use the catalogue so each item carries a real yield — a 4 L jug counts as 4 litres, a cord of wood as its energy content.',
      href: '/inventory',
      cta: 'Add supplies',
    },
  ]

  return (
    <Panel title="Get started" description="Two steps before the engine can tell you anything useful">
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => (
          <li
            key={s.title}
            className={cn(
              'flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between',
              s.done ? 'border-normal/40 bg-normal/5' : 'bg-surface',
            )}
          >
            <div className="flex min-w-0 gap-3">
              <span
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-sm font-mono text-[10px] font-bold tabular',
                  s.done ? 'bg-normal text-background' : 'bg-muted text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-xs font-semibold">
                  {s.title}
                  {s.done && <span className="ml-2 font-mono text-[10px] text-normal">done</span>}
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{s.detail}</p>
              </div>
            </div>
            {!s.done && (
              <Button size="sm" render={<Link href={s.href} />} className="shrink-0">
                {s.cta} <ArrowRight data-icon="inline-end" />
              </Button>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-4 border-t pt-3 text-[11px] text-muted-foreground">
        Everything stays on this device. Nothing is uploaded.
      </p>
    </Panel>
  )
}
