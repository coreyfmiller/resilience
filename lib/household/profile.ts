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
import {
  newHeatSourceId,
  type HeatingZone,
  type HeatSource,
  type HeatSourceType,
  type WoodCondition,
} from '@/lib/household/heating'
import type { StorageLocation, TreatmentMethod } from '@/lib/household/water'
import type { LoadEntry } from '@/lib/household/power'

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

  /**
   * Every heat source in the home, primary and backup.
   *
   * A list rather than one value because layered heating is normal — a heat
   * pump with an electric furnace, a wood stove and portable propane is an
   * ordinary setup, and in an outage the backups are the entire point.
   */
  heatSources: HeatSource[]

  /**
   * How much of the home is heated during a disruption.
   *
   * Retreating to one room cuts heat demand by around two-thirds and costs
   * nothing, which makes it the highest-leverage preparedness decision
   * available. Planning for whole-home heat in a long outage is usually the
   * wrong answer.
   */
  heatingZone: HeatingZone

  /** Seasoning of stored firewood. Green wood yields roughly half the heat. */
  woodCondition: WoodCondition

  /**
   * Whether piped natural gas is assumed to keep flowing during an outage.
   * Normally true — it is a separate utility — but earthquakes and deliberate
   * shutoffs interrupt it.
   */
  pipedGasAvailable: boolean

  /* Water */

  /**
   * Water heater tank volume in litres, or 0 for tankless.
   *
   * Usually the largest single reserve in the building and the one households
   * do not know they have. A typical 40-50 US gallon tank is 150-190 L, which
   * for a family of four is around ten days of drinking water sitting in the
   * basement.
   */
  waterHeaterLitres: number

  /**
   * Whether the household knows how to safely access the building's water.
   *
   * Deliberately opt-in and false by default. Counting the water heater
   * automatically would hand every household around 190 L of endurance they do
   * not know they have and could not retrieve under pressure — the same false
   * confidence this app exists to remove. Instead it is reported as an
   * opportunity with the procedure attached, and only counts once confirmed.
   */
  canAccessBuildingWater: boolean

  /** Where stored water is kept. Decides whether it freezes in a winter outage. */
  waterStorageLocation: StorageLocation

  /**
   * Treatment the household can actually perform.
   *
   * A list because no single method covers everything — a filter misses
   * viruses, bleach misses Cryptosporidium, and nothing but reverse osmosis
   * touches chemical contamination.
   */
  treatmentMethods: TreatmentMethod[]

  /* Power */

  /**
   * Appliances the household intends to run on backup power.
   *
   * Replaces a single flat kWh figure, which hid the distinction between a
   * 40 W CPAP and a 450 W oxygen concentrator, and could not express that a
   * well pump failing means no water at all.
   */
  loadEntries: LoadEntry[]

  /**
   * Continuous backup electrical output in kW — generator rating or inverter
   * capacity. Zero means none.
   *
   * Needed because "needs electricity" is not a yes/no question. An electric
   * furnace draws 10–20 kW and no portable generator will carry it; an oil
   * furnace blower draws 0.7 kW and a small generator runs it fine.
   */
  backupPowerKw: number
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
  heatSources: [],
  heatingZone: 'whole-home',
  woodCondition: 'seasoned',
  pipedGasAvailable: true,
  backupPowerKw: 0,
  // 170 L is a typical 45 US gallon tank. Set to 0 for tankless.
  waterHeaterLitres: 170,
  canAccessBuildingWater: false,
  waterStorageLocation: 'heated-interior',
  treatmentMethods: [],
  loadEntries: [],
}

/** Extract the subset the endurance calculation needs. */
export function toDwellingProfile(profile: HouseholdProfile): DwellingProfile {
  return {
    insulation: profile.insulation,
    outdoorTempC: profile.planningOutdoorTempC,
    indoorTargetC: profile.indoorTargetC,
    essentialLoadKwh: profile.essentialLoadKwh,
    hasWaterSource: profile.hasWaterSource,
    heatSources: profile.heatSources,
    backupPowerKw: profile.backupPowerKw,
    heatingZone: profile.heatingZone,
    woodCondition: profile.woodCondition,
    pipedGasAvailable: profile.pipedGasAvailable,
    waterHeaterLitres: profile.waterHeaterLitres,
    canAccessBuildingWater: profile.canAccessBuildingWater,
    treatmentMethods: profile.treatmentMethods,
    loadEntries: profile.loadEntries,
  }
}

/** Extract the subset the needs calculation needs. */
export function toNeedsContext(profile: HouseholdProfile): NeedsContext {
  return {
    climate: profile.climate,
    exertion: profile.exertion,
  }
}

/**
 * Legacy single-value heating field, kept only to migrate existing stored
 * profiles into the heatSources list. Not written by anything current.
 */
type LegacyHeatingType = 'wood' | 'propane' | 'oil' | 'natural-gas' | 'electric' | 'heat-pump' | 'none'

const LEGACY_HEATING_MAP: Record<LegacyHeatingType, HeatSourceType | null> = {
  wood: 'wood-stove',
  propane: 'propane-furnace',
  oil: 'oil-furnace',
  'natural-gas': 'gas-furnace',
  electric: 'electric-baseboard',
  'heat-pump': 'heat-pump',
  none: null,
}

/** Merge a stored profile over the defaults, so added fields get sane values. */
export function withDefaults(stored: Partial<HouseholdProfile> | undefined): HouseholdProfile {
  const merged = { ...DEFAULT_PROFILE, ...stored, id: 'profile' as const }

  // Migrate a profile saved before heating became a list.
  const legacy = (stored as { heatingType?: LegacyHeatingType } | undefined)?.heatingType
  if (legacy && merged.heatSources.length === 0) {
    const mapped = LEGACY_HEATING_MAP[legacy]
    if (mapped) {
      merged.heatSources = [{ id: newHeatSourceId(), type: mapped, isPrimary: true }]
    }
  }

  return merged
}

export const INSULATION_LABEL: Record<InsulationLevel, string> = {
  tight: 'Well insulated — new build or deep retrofit',
  average: 'Typical insulated home',
  leaky: 'Older, poorly insulated',
}
