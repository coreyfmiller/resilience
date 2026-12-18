'use client'

import { useMemo } from 'react'
import { useMembers } from '@/components/household/members-store'
import { useInventory } from '@/components/inventory/inventory-store'
import { useProfile } from '@/components/household/profile-store'
import { toSupplyItems, unclassified } from '@/lib/inventory/item'
import { aggregateSupply } from '@/lib/engine/supply'
import { householdDailyNeeds } from '@/lib/engine/needs'
import { computeEndurance } from '@/lib/engine/endurance'
import { nextMilestone, scorePreparedness, tierStatus } from '@/lib/engine/score'
import { toDwellingProfile, toNeedsContext } from '@/lib/household/profile'

/**
 * Runs the engine over the household's real data.
 *
 * Single entry point by design. Previously the overview, the simulator and the
 * calculators each derived household size their own way and disagreed; every
 * screen now reads from here so there is one answer to "how long do we last".
 */
export function useReadiness() {
  const { members } = useMembers()
  const { records, loading: inventoryLoading } = useInventory()
  const { profile, loading: profileLoading } = useProfile()

  return useMemo(() => {
    const needs = householdDailyNeeds(members, toNeedsContext(profile))
    const availability = aggregateSupply(toSupplyItems(records))
    const dwelling = toDwellingProfile(profile)
    const endurance = computeEndurance(members, needs, availability, dwelling, profile.targetDays)
    const score = scorePreparedness(endurance, profile.targetDays)

    return {
      loading: inventoryLoading || profileLoading,
      profile,
      members,
      records,
      needs,
      availability,
      endurance,
      score,
      tiers: tierStatus(endurance),
      nextTier: nextMilestone(endurance),
      /** Items the user entered that the engine cannot count yet. */
      unclassified: unclassified(records),
      /** True when there is simply nothing to calculate from. */
      empty: records.length === 0,
      /** True when nobody has been added, which makes needs meaningless. */
      noMembers: members.length === 0,
    }
  }, [members, records, profile, inventoryLoading, profileLoading])
}
