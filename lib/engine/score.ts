/**
 * Preparedness scoring.
 *
 * A score is only useful if it is honest. Two rules follow from that:
 *
 * 1. The score is always relative to the *selected* target. "68 out of 100" is
 *    meaningless on its own — 68 against 72 hours and 68 against a year describe
 *    completely different households. The old fixture stored a bare number.
 *
 * 2. A catastrophic gap must not average away. A household with no sanitation
 *    at all is not 83% ready because the other five resources look fine. The
 *    score is capped by its weakest life-critical resource.
 *
 * Pure.
 */

import type { EnduranceResult, ResourceEndurance, ResourceId } from './endurance'
import { TARGET_TIERS, tierForDays, type TargetTier } from './targets'
import { round } from './units'

/**
 * Relative importance, weighted by how quickly the failure harms people in a
 * shelter-in-place scenario. Sums to 100.
 *
 * Water and heat dominate because dehydration kills in about three days and
 * hypothermia kills in hours. Food is weighted lower not because it matters
 * less but because a healthy adult survives weeks without it, so it is rarely
 * the thing that ends a household's stay.
 */
export const RESOURCE_WEIGHT: Record<ResourceId, number> = {
  water: 25,
  heat: 20,
  sanitation: 15,
  medical: 15,
  food: 15,
  power: 10,
}

/**
 * Resources whose total absence caps the overall score regardless of how well
 * stocked everything else is. You cannot be "well prepared" with no water.
 */
const LIFE_CRITICAL: ResourceId[] = ['water', 'heat', 'sanitation', 'medical']

/** Score ceiling applied when a life-critical resource is at zero. */
const CRITICAL_FAILURE_CEILING = 40

export type ResourceScore = {
  resource: ResourceId
  label: string
  /** Fraction of the target covered, 0–1. */
  coverage: number
  /** Coverage as a percentage, rounded. */
  percent: number
  weight: number
  days: number
  /** Days still needed to reach the target. Zero when met. */
  shortfallDays: number
  /**
   * False when the resource does not constrain this household at all — nobody
   * takes medication, or the climate needs no heating.
   *
   * Inapplicable resources are excluded from the weighting rather than counted
   * as fully covered. Otherwise a household owning nothing scores points for
   * problems it does not have: with medical treated as 100%, an empty
   * inventory scored 15 out of 100.
   */
  applicable: boolean
}

export type PreparednessScore = {
  /** 0–100 against the selected target. */
  score: number
  /** The tier the household has actually achieved, which is often the more
   *  meaningful statement: "you are 72-hour ready" beats "you scored 41". */
  achievedTier: TargetTier
  /** The tier being aimed at. */
  targetDays: number
  /** Per-resource breakdown, worst first. */
  resources: ResourceScore[]
  /** The resource holding the score back. */
  limitedBy: ResourceId
  /** Set when the score was capped by a life-critical failure. */
  cappedReason?: string
  basis: string
}

function coverageOf(resource: ResourceEndurance, targetDays: number): number {
  if (targetDays <= 0) return 1
  if (!Number.isFinite(resource.days)) return 1
  return Math.min(1, Math.max(0, resource.days / targetDays))
}

/**
 * Score the household against a target.
 *
 * `targetDays` is required rather than defaulted — the product decision is that
 * the user selects the duration, so there is no sensible default to hide here.
 */
export function scorePreparedness(
  endurance: EnduranceResult,
  targetDays: number,
): PreparednessScore {
  const resources: ResourceScore[] = endurance.resources
    .map((r) => {
      // Infinity means the resource places no constraint on this household.
      const applicable = Number.isFinite(r.days)
      const coverage = coverageOf(r, targetDays)
      return {
        resource: r.resource,
        label: r.label,
        coverage,
        percent: round(coverage * 100),
        weight: RESOURCE_WEIGHT[r.resource],
        days: r.days,
        shortfallDays: applicable ? Math.max(0, round(targetDays - r.days, 1)) : 0,
        applicable,
      }
    })
    .sort((a, b) => a.coverage - b.coverage)

  const scored = resources.filter((r) => r.applicable)
  const totalWeight = scored.reduce((sum, r) => sum + r.weight, 0)
  const weighted = scored.reduce((sum, r) => sum + r.coverage * r.weight, 0)
  const raw = totalWeight > 0 ? (weighted / totalWeight) * 100 : 0

  // Cap on total failure of anything life-critical.
  const zeroed = scored.filter((r) => r.days <= 0 && LIFE_CRITICAL.includes(r.resource))
  const capped = zeroed.length > 0 ? Math.min(raw, CRITICAL_FAILURE_CEILING) : raw

  const achievedTier = tierForDays(Number.isFinite(endurance.days) ? endurance.days : TARGET_TIERS[TARGET_TIERS.length - 1].days)

  return {
    score: round(capped),
    achievedTier,
    targetDays,
    resources,
    limitedBy: endurance.limitedBy,
    cappedReason:
      zeroed.length > 0
        ? `Score capped at ${CRITICAL_FAILURE_CEILING} — ${zeroed
            .map((z) => z.label.toLowerCase())
            .join(' and ')} ${zeroed.length === 1 ? 'is' : 'are'} at zero, which no amount of other supplies offsets.`
        : undefined,
    basis: `Weighted coverage against a ${targetDays}-day target; limited by ${resources[0]?.label.toLowerCase() ?? 'nothing'}`,
  }
}

/**
 * Whether the household has actually reached a given tier.
 * Used for the "you are 72-hour ready, not yet 2-week ready" framing.
 */
export function tierStatus(
  endurance: EnduranceResult,
): { tier: TargetTier; met: boolean }[] {
  return TARGET_TIERS.map((tier) => ({ tier, met: endurance.days >= tier.days }))
}

/**
 * The next meaningful milestone — the lowest tier not yet reached.
 * Gives the UI something concrete to aim at rather than an abstract score.
 */
export function nextMilestone(endurance: EnduranceResult): TargetTier | undefined {
  return TARGET_TIERS.find((tier) => endurance.days < tier.days)
}
