/**
 * What a household actually has, expressed in units the engine can divide.
 *
 * The distinction that makes this work: some items *contribute a quantity* and
 * some *enable a capability*. Twenty litres of gasoline is worth zero days of
 * electricity without a working generator, and fifty purification tablets are
 * worth nothing without water to treat. The original data modelled both as
 * "inventory with a target", which is why a generator sat in the list claiming
 * `daysCovered: 0` while being the thing the entire power estimate depends on.
 *
 * Pure. SI throughout.
 */

import {
  BATTERY_USABLE_FRACTION,
  ENERGY_PER_CORD_HARDWOOD,
  ENERGY_PER_KG_PROPANE,
  GENERATOR_FUEL_PER_KWH,
  PROPANE_CYLINDER_20LB_KG,
  WOOD_STOVE_EFFICIENCY,
} from './constants'
import { mjToKwh, round } from './units'

/* ---------- Capabilities ---------- */

/**
 * Things a household can *do*. Gates on consumables: fuel without a burner is
 * inert, and dirty water without treatment is not drinking water.
 */
export type Capability =
  | 'generate-electricity'
  | 'heat-with-wood'
  | 'heat-with-pellets'
  | 'heat-with-propane'
  | 'heat-with-kerosene'
  | 'heat-with-oil'
  | 'cook-off-grid'
  | 'treat-water'
  | 'collect-water'
  | 'manage-waste'
  | 'receive-broadcast'
  /** Carbon monoxide detection. Life-safety for any indoor combustion. */
  | 'detect-co'

export const CAPABILITY_LABEL: Record<Capability, string> = {
  'generate-electricity': 'Generate electricity',
  'heat-with-wood': 'Heat with wood',
  'heat-with-pellets': 'Heat with pellets',
  'heat-with-propane': 'Heat with propane',
  'heat-with-kerosene': 'Heat with kerosene',
  'heat-with-oil': 'Heat with oil',
  'cook-off-grid': 'Cook without grid power',
  'treat-water': 'Treat water',
  'collect-water': 'Collect water',
  'manage-waste': 'Manage human waste',
  'receive-broadcast': 'Receive emergency broadcast',
  'detect-co': 'Detect carbon monoxide',
}

/**
 * Equipment that has not been tested is not equipment you can rely on. A
 * generator untested for 94 days is a meaningful risk, not a footnote, so
 * condition is modelled rather than assumed.
 */
export type Condition = 'working' | 'untested' | 'broken'

/* ---------- What one unit of an item provides ---------- */

export type Yield =
  /** Potable water already stored. */
  | { type: 'water'; litresPerUnit: number }
  /** Food energy. */
  | { type: 'food'; kcalPerUnit: number }
  /** Pet food, tracked separately — kibble is not interchangeable with rice. */
  | { type: 'pet-food'; kcalPerUnit: number }
  /** Liquid or solid fuel, by energy content. */
  | { type: 'fuel'; fuel: FuelType; mjPerUnit: number }
  /** Electricity already stored in a battery. */
  | { type: 'stored-electricity'; wattHoursPerUnit: number }
  /** Capacity to make unsafe water drinkable. Useless without a source. */
  | { type: 'water-treatment'; litresPerUnit: number }
  /** One person-use of a waste system. */
  | { type: 'sanitation'; usesPerUnit: number }
  /** Days of a specific member's prescription. */
  | { type: 'medication'; memberId: string; daysPerUnit: number }
  /** Equipment. Provides no quantity; unlocks a capability. */
  | { type: 'capability'; capability: Capability; condition: Condition }

export type FuelType =
  | 'gasoline'
  | 'diesel'
  | 'propane'
  | 'kerosene'
  /** #2 fuel oil. Chemically close to diesel but stored and burned separately. */
  | 'heating-oil'
  | 'wood'
  | 'pellets'

/** Which capability is required to extract useful work from each fuel. */
export const FUEL_REQUIRES: Record<FuelType, Capability> = {
  gasoline: 'generate-electricity',
  diesel: 'generate-electricity',
  propane: 'heat-with-propane',
  kerosene: 'heat-with-kerosene',
  'heating-oil': 'heat-with-oil',
  wood: 'heat-with-wood',
  pellets: 'heat-with-pellets',
}

/**
 * Fuels that can produce heat, as opposed to only electricity.
 *
 * Narrowed rather than typed as FuelType[] so it is assignable to the heating
 * model's HeatFuel without a cast — gasoline and diesel are not heating fuels
 * and must not reach the heat calculation.
 */
export type HeatingFuelType = Extract<
  FuelType,
  'wood' | 'pellets' | 'propane' | 'kerosene' | 'heating-oil'
>

export const HEATING_FUELS: HeatingFuelType[] = [
  'wood',
  'pellets',
  'propane',
  'kerosene',
  'heating-oil',
]

export type SupplyItem = {
  id: string
  name: string
  quantity: number
  /** Unit label for display only; the engine uses `yield`. */
  unit: string
  yield: Yield
  expires?: string | null
  location?: string
}

/* ---------- Aggregated availability ---------- */

export type Availability = {
  /** Potable water on hand, litres. */
  waterL: number
  /** Water that could be made potable, given a source. Reported separately
   *  because treatment capacity is not a supply until there is water to treat. */
  treatableL: number
  /** Human food energy, kcal. */
  foodKcal: number
  /** Pet food energy, kcal. */
  petFoodKcal: number
  /** Fuel energy by type, MJ. */
  fuelMJ: Record<FuelType, number>
  /** Usable stored electricity, Wh, after depth-of-discharge and inverter loss. */
  storedWh: number
  /** Person-uses of waste management. */
  sanitationUses: number
  /** Days of supply per member, keyed by member id, worst drug first. */
  medicationDays: Record<string, number>
  /** Capabilities the household has, and in what condition. */
  capabilities: Partial<Record<Capability, Condition>>
}

function emptyFuel(): Record<FuelType, number> {
  return {
    gasoline: 0,
    diesel: 0,
    propane: 0,
    kerosene: 0,
    'heating-oil': 0,
    wood: 0,
    pellets: 0,
  }
}

/**
 * Collapse an inventory into resource totals.
 *
 * Items whose quantity is zero still register their capability as absent, which
 * matters: owning a broken generator and owning no generator are different
 * states, and both differ from owning a tested one.
 */
export function aggregateSupply(items: SupplyItem[]): Availability {
  const result: Availability = {
    waterL: 0,
    treatableL: 0,
    foodKcal: 0,
    petFoodKcal: 0,
    fuelMJ: emptyFuel(),
    storedWh: 0,
    sanitationUses: 0,
    medicationDays: {},
    capabilities: {},
  }

  for (const item of items) {
    const q = Math.max(0, item.quantity)
    const y = item.yield

    switch (y.type) {
      case 'water':
        result.waterL += q * y.litresPerUnit
        break
      case 'food':
        result.foodKcal += q * y.kcalPerUnit
        break
      case 'pet-food':
        result.petFoodKcal += q * y.kcalPerUnit
        break
      case 'fuel':
        result.fuelMJ[y.fuel] += q * y.mjPerUnit
        break
      case 'stored-electricity':
        result.storedWh += q * y.wattHoursPerUnit * BATTERY_USABLE_FRACTION.value
        break
      case 'water-treatment':
        result.treatableL += q * y.litresPerUnit
        break
      case 'sanitation':
        result.sanitationUses += q * y.usesPerUnit
        break
      case 'medication': {
        const days = q * y.daysPerUnit
        const existing = result.medicationDays[y.memberId]
        // A member's medical endurance is set by their *shortest* supply, not
        // the total: having a year of metformin does not cover a 12-day insulin
        // gap.
        result.medicationDays[y.memberId] = existing === undefined ? days : Math.min(existing, days)
        break
      }
      case 'capability': {
        // Quantity zero means the household does not actually have it.
        const condition: Condition = q > 0 ? y.condition : 'broken'
        const existing = result.capabilities[y.capability]
        // Keep the best condition available — one working stove beats two broken ones.
        result.capabilities[y.capability] = betterCondition(existing, condition)
        break
      }
    }
  }

  result.waterL = round(result.waterL, 2)
  result.treatableL = round(result.treatableL, 2)
  result.foodKcal = round(result.foodKcal)
  result.petFoodKcal = round(result.petFoodKcal)
  result.storedWh = round(result.storedWh)
  result.sanitationUses = round(result.sanitationUses, 1)
  for (const fuel of Object.keys(result.fuelMJ) as FuelType[]) {
    result.fuelMJ[fuel] = round(result.fuelMJ[fuel], 2)
  }

  return result
}

const CONDITION_RANK: Record<Condition, number> = { broken: 0, untested: 1, working: 2 }

function betterCondition(a: Condition | undefined, b: Condition): Condition {
  if (!a) return b
  return CONDITION_RANK[b] > CONDITION_RANK[a] ? b : a
}

/** Whether a capability is present and usable. Untested counts as usable but
 *  should be surfaced as a risk, not hidden. */
export function hasCapability(availability: Availability, capability: Capability): boolean {
  const condition = availability.capabilities[capability]
  return condition === 'working' || condition === 'untested'
}

/* ---------- Converting fuel into useful output ---------- */

/**
 * Electricity obtainable from stored liquid fuel, in watt-hours.
 * Zero without a generator — the point of the capability model.
 */
export function electricityFromFuel(availability: Availability): number {
  if (!hasCapability(availability, 'generate-electricity')) return 0
  const litres = litresFromMJ(availability.fuelMJ.gasoline, 'gasoline')
    + litresFromMJ(availability.fuelMJ.diesel, 'diesel')
  const kwh = litres / GENERATOR_FUEL_PER_KWH.value
  return round(kwh * 1000)
}

/**
 * Usable heat from stored fuels, in MJ, using a flat efficiency per fuel.
 *
 * Retained for simple cases and tests. The household path uses
 * `efficiencyForFuel` from lib/household/heating instead, which accounts for
 * which appliance can actually run off-grid, its real efficiency, and
 * cold-weather derating.
 */
export function heatFromFuel(availability: Availability): number {
  let mj = 0
  if (hasCapability(availability, 'heat-with-wood')) {
    mj += availability.fuelMJ.wood * WOOD_STOVE_EFFICIENCY.value
  }
  if (hasCapability(availability, 'heat-with-pellets')) {
    mj += availability.fuelMJ.pellets * 0.75
  }
  if (hasCapability(availability, 'heat-with-propane')) {
    mj += availability.fuelMJ.propane * 0.9
  }
  if (hasCapability(availability, 'heat-with-kerosene')) {
    mj += availability.fuelMJ.kerosene * 0.9
  }
  if (hasCapability(availability, 'heat-with-oil')) {
    mj += availability.fuelMJ['heating-oil'] * 0.85
  }
  return round(mj, 2)
}

/** Total electricity available: batteries plus what the generator can make. */
export function totalElectricityWh(availability: Availability): number {
  return round(availability.storedWh + electricityFromFuel(availability))
}

/* ---------- Helpers for expressing common items ---------- */

/** Energy density of liquid fuels, MJ per litre (lower heating value). */
const MJ_PER_LITRE = {
  gasoline: 32,
  diesel: 36,
  kerosene: 35,
  'heating-oil': 36,
} as const

type LiquidFuel = keyof typeof MJ_PER_LITRE

function litresFromMJ(mj: number, fuel: 'gasoline' | 'diesel'): number {
  return mj / MJ_PER_LITRE[fuel]
}

/** A litre of liquid fuel expressed as energy. */
export function fuelLitres(fuel: LiquidFuel, litres: number): Yield {
  return { type: 'fuel', fuel, mjPerUnit: MJ_PER_LITRE[fuel] * litres }
}

/**
 * A kilogram of wood pellets.
 * Pellets are kiln-dried to under 10% moisture, which is why they are
 * consistent where cordwood is not.
 */
export function pelletsKg(kg = 1): Yield {
  return { type: 'fuel', fuel: 'pellets', mjPerUnit: 17.5 * kg }
}

/** A standard 20 lb propane cylinder. */
export function propaneCylinder20lb(): Yield {
  return {
    type: 'fuel',
    fuel: 'propane',
    mjPerUnit: PROPANE_CYLINDER_20LB_KG.value * ENERGY_PER_KG_PROPANE.value,
  }
}

/** A cord of seasoned hardwood. */
export function cordOfWood(): Yield {
  return { type: 'fuel', fuel: 'wood', mjPerUnit: ENERGY_PER_CORD_HARDWOOD.value }
}

/** Convert stored fuel energy to kWh for display. */
export function fuelAsKwh(mj: number): number {
  return round(mjToKwh(mj), 1)
}
