/**
 * The household profile: everything the engine needs that is not a person or
 * an item on a shelf.
 *
 * Replaces the HOUSEHOLD fixture, which hardcoded a Halifax address, a
 * composition string that disagreed with the member list, and a bare score.
 */

import type { DwellingProfile } from '@/lib/engine/endurance'
import type { UnitSystem } from '@/lib/engine/units'
import type { NeedsContext } from '@/lib/engine/needs'

export type InsulationLevel = 'tight' | 'average' | 'leaky'

export type HouseholdProfile = {
  /** Fixed id — there is exactly one profile per device. */
  id: 'profile'
  name: string
  /** Free text. Used for display only; climate is set explicitly below so the
   *  engine never has to geocode or guess. */
  location: string
  unitSystem: UnitSystem
  /** Selected preparedness target in days. The product decision is that the
   *  user picks this, so it is stored rather than defaulted at the call site. */
  targetDays: number

  /* Dwelling */
  insulation: InsulationLevel
  /** Average outdoor temperature to plan against, °C. The cold-season average
   *  matters far more than the annual one — you prepare for the hard case. */
  planningOutdoorTempC: number
  /** Indoor temperature to hold, °C. */
  indoorTargetC: number
  /** Essential daily electrical load, kWh — fridge, lights, pumps, medical. */
  essentialLoadKwh: number
  /** A well, rain capture, or reachable surface water. Gates whether water
   *  treatment capacity counts as supply. */
  hasWaterSource: boolean

  /* Planning assumptions */
  climate: NonNullable<NeedsContext['climate']>
  exertion: NonNullable<NeedsContext['exertion']>
}

/**
 * Defaults chosen to be plausible rather than flattering.
 *
 * `average` insulation and -10 °C suit a cold-season North American household;
 * a user in Phoenix or Vancouver should change them, and the UI should ask.
 * 3 kWh/day covers a fridge, LED lighting, device charging and a furnace fan —
 * not air conditioning or electric heat.
 */
export const DEFAULT_PROFILE: HouseholdProfile = {
  id: 'profile',
  name: 'My household',
  location: '',
  unitSystem: 'metric',
  targetDays: 3,
  insulation: 'average',
  planningOutdoorTempC: -10,
  indoorTargetC: 15,
  essentialLoadKwh: 3,
  hasWaterSource: false,
  climate: 'temperate',
  exertion: 'normal',
}

/** Extract the subset the endurance calculation needs. */
export function toDwellingProfile(profile: HouseholdProfile): DwellingProfile {
  return {
    insulation: profile.insulation,
    outdoorTempC: profile.planningOutdoorTempC,
    indoorTargetC: profile.indoorTargetC,
    essentialLoadKwh: profile.essentialLoadKwh,
    hasWaterSource: profile.hasWaterSource,
  }
}

/** Extract the subset the needs calculation needs. */
export function toNeedsContext(profile: HouseholdProfile): NeedsContext {
  return {
    climate: profile.climate,
    exertion: profile.exertion,
  }
}

/** Merge a stored profile over the defaults, so added fields get sane values. */
export function withDefaults(stored: Partial<HouseholdProfile> | undefined): HouseholdProfile {
  return { ...DEFAULT_PROFILE, ...stored, id: 'profile' }
}

export const INSULATION_LABEL: Record<InsulationLevel, string> = {
  tight: 'Well insulated — new build or deep retrofit',
  average: 'Typical insulated home',
  leaky: 'Older, poorly insulated',
}
