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

  /**
   * Whether the setup flow has been completed or dismissed.
   *
   * Tracked on the profile rather than separately so it persists with
   * everything else and survives a reload — otherwise onboarding reappears on
   * every visit, which is worse than not having it.
   */
  onboardingComplete: boolean
  /** Primary heating method, which determines which fuels are usable. */
  heatingType: HeatingType
}

/**
 * How the home is heated. Drives which stored fuel can actually become heat —
 * a household with electric baseboards and three cords of wood has no heat
 * without a stove, which is exactly the stranded-supply case the engine flags.
 */
export type HeatingType =
  | 'wood'
  | 'propane'
  | 'oil'
  | 'natural-gas'
  | 'electric'
  | 'heat-pump'
  | 'none'

export const HEATING_LABEL: Record<HeatingType, string> = {
  wood: 'Wood stove or fireplace insert',
  propane: 'Propane',
  oil: 'Oil furnace',
  'natural-gas': 'Natural gas',
  electric: 'Electric baseboard or furnace',
  'heat-pump': 'Heat pump',
  none: 'No heating needed',
}

/**
 * Whether the primary heating method keeps working without grid electricity.
 * Most do not: an oil or gas furnace needs a powered blower, and a heat pump
 * needs the grid outright. This is the single most commonly missed dependency
 * in household preparedness.
 */
export const HEATING_NEEDS_POWER: Record<HeatingType, boolean> = {
  wood: false,
  propane: false,
  oil: true,
  'natural-gas': true,
  electric: true,
  'heat-pump': true,
  none: false,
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
  onboardingComplete: false,
  heatingType: 'electric',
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
