/**
 * How long the household lasts, and what runs out first.
 *
 * This is the number the product exists to produce. Everything else — the
 * score, the shopping list, the simulator — is derived from it.
 *
 * Pure. SI throughout. `Infinity` means "not limited by this resource", which
 * is distinct from zero and must not be collapsed into a large number.
 */

import type { Member } from '@/lib/members'
import { SANITATION_USES_PER_PERSON_DAY, SHELTER_INDOOR_TARGET_C, HEAT_LOSS_W_PER_K } from './constants'
import type { HouseholdNeeds } from './needs'
import {
  electricityFromFuel,
  hasCapability,
  type Availability,
} from './supply'
import {
  efficiencyForFuel,
  heatSourceStatus,
  isPiped,
  WOOD_CONDITION_FACTOR,
  ZONE_FACTOR,
  ZONE_LABEL,
  type HeatingContext,
  type HeatingZone,
  type HeatSource,
  type WoodCondition,
} from '@/lib/household/heating'
import { HEATING_FUELS } from './supply'
import { hiddenReserveLitres, type TreatmentMethod } from '@/lib/household/water'
import { analyseLoads, type LoadEntry } from '@/lib/household/power'
import {
  generatorFuelAdvice,
  medicationAdvice,
  waterStorageAdvice,
  type StrategyAdvice,
} from './targets'
import { GENERATOR_FUEL_PER_KWH } from './constants'
import { round } from './units'

/* ---------- Inputs ---------- */

export type DwellingProfile = {
  /** Insulation quality. The largest single error source in heating estimates. */
  insulation: keyof typeof HEAT_LOSS_W_PER_K
  /** Average outdoor temperature to plan against, °C. */
  outdoorTempC: number
  /** Indoor temperature to maintain, °C. Defaults to the safe shelter minimum. */
  indoorTargetC?: number
  /** Essential daily electrical load in kWh — fridge, lights, pumps, medical.
   *  Excludes heating, which is modelled separately via heat sources. */
  essentialLoadKwh: number
  /** Whether a usable water source exists on or near the property. */
  hasWaterSource?: boolean
  /**
   * Heat sources installed in the home, and the backup power available to run
   * the ones that need electricity.
   *
   * Heating appliances live on the household profile rather than in inventory:
   * a wood stove is part of the building, not a supply, and modelling it in
   * both places is how the four-way household-size disagreement happened.
   */
  heatSources?: HeatSource[]
  backupPowerKw?: number
  /** How much of the dwelling is being heated. Defaults to the whole home. */
  heatingZone?: HeatingZone
  /** Water heater tank volume, litres. Usually the largest hidden reserve. */
  waterHeaterLitres?: number
  /** Whether the household can actually retrieve the building's water. */
  canAccessBuildingWater?: boolean
  /** Treatment the household can perform. Gates whether a source is usable. */
  treatmentMethods?: TreatmentMethod[]
  /** Appliance load list. Overrides essentialLoadKwh when present. */
  loadEntries?: LoadEntry[]
  /** Seasoning of stored firewood. Green wood is roughly half the usable heat. */
  woodCondition?: WoodCondition
  /** Whether piped gas is assumed to keep flowing. Normally true in an outage. */
  pipedGasAvailable?: boolean
}

/* ---------- Output ---------- */

export type ResourceId = 'water' | 'food' | 'power' | 'heat' | 'sanitation' | 'medical'

export type ResourceEndurance = {
  resource: ResourceId
  label: string
  /** Days of supply. Infinity when this resource does not constrain. */
  days: number
  /** How the figure was reached, for display. */
  basis: string
  /** Blocking problem, if the resource is unavailable for a structural reason. */
  blocker?: string
  /**
   * Days available at no cost that the household has not claimed — currently
   * the building's own water. Reported separately from `days` so the headline
   * figure never flatters a household for a reserve it cannot reach.
   */
  opportunity?: { litres: number; extraDays: number; detail: string }
  /** Strategy guidance once the target exceeds what storage can cover. */
  advice?: StrategyAdvice
}

export type EnduranceResult = {
  /** Days until the first resource runs out. */
  days: number
  /** The resource that runs out first. */
  limitedBy: ResourceId
  /** All resources, worst first. */
  resources: ResourceEndurance[]
  /** Resources below the requested target. */
  shortfalls: ResourceEndurance[]
  basis: string
}

const LABEL: Record<ResourceId, string> = {
  water: 'Water',
  food: 'Food',
  power: 'Power',
  heat: 'Heating',
  sanitation: 'Sanitation',
  medical: 'Medical',
}

/**
 * Tie-break order when several resources run out on the same day, ranked by how
 * quickly the failure actually harms people. Without this, the "limited by"
 * answer is decided by array order, which is arbitrary and occasionally absurd —
 * a household with nothing would be told food is its most pressing problem.
 *
 * Dehydration kills in about three days. Hypothermia kills in hours at -20 °C.
 * An insulin-dependent diabetic fails within days. Poor sanitation causes
 * disease over days to weeks. Starvation takes weeks. Loss of power is mostly
 * an enabler of the others rather than directly lethal.
 */
const CRITICALITY: Record<ResourceId, number> = {
  water: 0,
  heat: 1,
  medical: 2,
  sanitation: 3,
  food: 4,
  power: 5,
}

/** Divide guarding both zero-supply and zero-demand. */
function daysOf(supply: number, perDay: number): number {
  if (perDay <= 0) return Infinity
  if (supply <= 0) return 0
  return supply / perDay
}

/* ---------- Per-resource calculations ---------- */

function waterEndurance(
  needs: HouseholdNeeds,
  availability: Availability,
  dwelling: DwellingProfile,
): ResourceEndurance {
  const perDay = needs.totalWaterL
  const methods = dwelling.treatmentMethods ?? []
  // Inventory can also supply treatment (a filter recorded as equipment).
  const canTreat = methods.length > 0 || hasCapability(availability, 'treat-water')
  const hasSource = dwelling.hasWaterSource === true

  // Water already in the building — usually the largest reserve a household
  // owns and the one they do not know about. Only counted once the household
  // confirms they know how to get at it safely; otherwise it is reported as an
  // opportunity rather than quietly inflating the figure.
  const building = hiddenReserveLitres({ waterHeaterLitres: dwelling.waterHeaterLitres })
  const buildingCounted = dwelling.canAccessBuildingWater === true ? building.litres : 0

  // Treatment capacity only becomes supply when there is raw water to treat.
  // Tablets in a drawer with no source are not a reserve.
  const usableTreatable = canTreat && hasSource ? availability.treatableL : 0
  const total = availability.waterL + buildingCounted + usableTreatable
  const days = daysOf(total, perDay)

  const parts = [`${availability.waterL} L stored`]
  if (buildingCounted > 0) {
    parts.push(
      `${buildingCounted} L in the building (${building.breakdown.map((b) => b.label.toLowerCase()).join(', ')})`,
    )
  }
  if (usableTreatable > 0) parts.push(`${usableTreatable} L treatable from your source`)
  else if (availability.treatableL > 0 && !hasSource) {
    parts.push(`${availability.treatableL} L of treatment capacity unusable — no water source recorded`)
  }

  // A source without the means to make it safe is not a water supply.
  const sourceUntreatable = hasSource && !canTreat

  // An unclaimed reserve is the cheapest improvement available: it costs
  // nothing and is usually worth more days than any purchase.
  const opportunity =
    buildingCounted === 0 && building.litres > 0
      ? {
          litres: building.litres,
          extraDays: round(building.litres / Math.max(perDay, 0.01), 1),
          detail: `About ${building.litres} L is already sitting in your ${building.breakdown
            .map((b) => b.label.toLowerCase())
            .join(' and ')} — roughly ${round(building.litres / Math.max(perDay, 0.01), 1)} more days for this household, at no cost. It only counts once you know how to drain it safely.`,
        }
      : undefined

  return {
    resource: 'water',
    label: LABEL.water,
    days: round(days, 1),
    basis: `${parts.join(', ')} ÷ ${perDay} L/day`,
    blocker: sourceUntreatable
      ? 'You have a water source but no way to make it safe to drink. Boiling needs only fuel and a pot.'
      : undefined,
    opportunity,
    advice: waterStorageAdvice(perDay),
  }
}

function foodEndurance(needs: HouseholdNeeds, availability: Availability): ResourceEndurance {
  const days = daysOf(availability.foodKcal, needs.kcal)
  const canCook = hasCapability(availability, 'cook-off-grid')
  return {
    resource: 'food',
    label: LABEL.food,
    days: round(days, 1),
    basis: `${availability.foodKcal.toLocaleString()} kcal ÷ ${needs.kcal.toLocaleString()} kcal/day`,
    blocker: canCook
      ? undefined
      : 'No off-grid cooking method recorded. Much of this food needs heat to be edible.',
  }
}

function powerEndurance(availability: Availability, dwelling: DwellingProfile): ResourceEndurance {
  // A real load list beats a flat figure: it distinguishes a 40 W CPAP from a
  // 450 W oxygen concentrator and accounts for duty cycle.
  const loads = dwelling.loadEntries ?? []
  const analysis = loads.length > 0 ? analyseLoads(loads) : null
  const dailyKwh = analysis ? analysis.dailyKwh : dwelling.essentialLoadKwh
  const perDayWh = dailyKwh * 1000

  const fromFuel = electricityFromFuel(availability)
  const total = availability.storedWh + fromFuel
  const days = daysOf(total, perDayWh)

  const hasGenerator = hasCapability(availability, 'generate-electricity')
  const strandedFuel = availability.fuelMJ.gasoline + availability.fuelMJ.diesel > 0 && !hasGenerator

  const parts = [`${availability.storedWh} Wh stored`]
  if (fromFuel > 0) parts.push(`${fromFuel} Wh from generator fuel`)

  // Life-critical equipment changes the nature of a power shortfall from an
  // inconvenience into the most urgent problem in the household.
  const lifeCritical = analysis && analysis.lifeCriticalKwh > 0
  const lifeCriticalDays = lifeCritical
    ? daysOf(total, analysis.lifeCriticalKwh * 1000)
    : Infinity

  let blocker: string | undefined
  if (strandedFuel) {
    blocker = 'You hold generator fuel but no working generator, so it provides no electricity.'
  } else if (lifeCritical && analysis && total <= 0) {
    blocker = `Someone depends on powered equipment (${analysis.perAppliance
      .filter((a) => a.spec.criticality === 'life-critical')
      .map((a) => a.spec.label.toLowerCase())
      .join(', ')}) and you have no stored or generated electricity at all.`
  }

  return {
    resource: 'power',
    label: LABEL.power,
    days: round(days, 1),
    basis: analysis
      ? `${parts.join(' + ')} ÷ ${round(dailyKwh, 2)} kWh/day across ${analysis.perAppliance.length} appliance${analysis.perAppliance.length === 1 ? '' : 's'}${
          lifeCritical ? `; life-critical loads alone would last ${round(lifeCriticalDays, 1)} days` : ''
        }`
      : `${parts.join(' + ')} ÷ ${perDayWh} Wh/day`,
    blocker,
    advice: hasGenerator ? generatorFuelAdvice(dailyKwh, GENERATOR_FUEL_PER_KWH.value) : undefined,
  }
}

function heatEndurance(availability: Availability, dwelling: DwellingProfile): ResourceEndurance {
  const indoor = dwelling.indoorTargetC ?? SHELTER_INDOOR_TARGET_C.value
  const deltaT = Math.max(0, indoor - dwelling.outdoorTempC)
  // Zone factor first: retreating to one room is the single highest-leverage
  // thing a household can do, and it costs nothing.
  const zoneFactor = ZONE_FACTOR[dwelling.heatingZone ?? 'whole-home']
  const lossW = HEAT_LOSS_W_PER_K[dwelling.insulation].value * deltaT * zoneFactor
  // Watts to MJ per day: W × 86,400 s ÷ 1,000,000.
  const perDayMJ = (lossW * 86_400) / 1_000_000

  const sources = dwelling.heatSources ?? []
  const context: HeatingContext = {
    backupPowerKw: dwelling.backupPowerKw ?? 0,
    outdoorTempC: dwelling.outdoorTempC,
    pipedGasAvailable: dwelling.pipedGasAvailable,
  }
  const statuses = heatSourceStatus(sources, context)
  const offGrid = statuses.filter((s) => s.availableOffGrid)

  // Piped gas that still flows is effectively unlimited fuel, so the only
  // question is whether the blower can run. This is why a gas furnace plus a
  // small generator is such a strong setup.
  const unlimitedPiped = offGrid.some((s) => isPiped(s.spec.fuel))

  // Usable heat, counting each fuel at the efficiency of the best appliance
  // that can actually burn it off-grid, derated for cold.
  let usableMJ = 0
  const contributions: string[] = []
  for (const fuel of HEATING_FUELS) {
    const stored = availability.fuelMJ[fuel]
    if (stored <= 0) continue
    const efficiency = efficiencyForFuel(sources, context, fuel)
    if (efficiency === undefined) continue
    const woodFactor =
      fuel === 'wood' ? WOOD_CONDITION_FACTOR[dwelling.woodCondition ?? 'seasoned'] : 1
    const contribution = stored * efficiency * woodFactor
    usableMJ += contribution
    contributions.push(
      `${round(stored)} MJ of ${fuel} at ${Math.round(efficiency * 100)}%${
        woodFactor < 1 ? ` × ${Math.round(woodFactor * 100)}% for seasoning` : ''
      }`,
    )
  }

  const days = unlimitedPiped ? Infinity : daysOf(usableMJ, perDayMJ)

  // Fuel on hand that nothing available off-grid can burn.
  const strandedFuels = HEATING_FUELS.filter(
    (f) => availability.fuelMJ[f] > 0 && efficiencyForFuel(sources, context, f) === undefined,
  )

  // Sources that exist but cannot run without the grid.
  const gridBound = statuses.filter((s) => !s.availableOffGrid)

  let blocker: string | undefined
  if (sources.length === 0) {
    blocker = 'No heat sources recorded. Add them in settings so heating can be assessed.'
  } else if (offGrid.length === 0) {
    blocker = `Nothing you have produces heat without the grid. ${gridBound
      .map((s) => `${s.spec.label}: ${s.reason}`)
      .join(' ')}`
  } else if (strandedFuels.length > 0) {
    blocker = `You hold ${strandedFuels.join(' and ')} but nothing that can burn ${strandedFuels.length === 1 ? 'it' : 'them'} without grid power.`
  } else if (usableMJ === 0) {
    blocker = `You can heat without the grid using ${offGrid
      .map((s) => s.spec.label.toLowerCase())
      .join(' or ')}, but have no fuel stored for it.`
  }

  const zone = dwelling.heatingZone ?? 'whole-home'
  const zoneNote = zone === 'whole-home' ? '' : `, heating ${ZONE_LABEL[zone].toLowerCase()}`

  return {
    resource: 'heat',
    label: LABEL.heat,
    days: deltaT === 0 ? Infinity : unlimitedPiped ? Infinity : round(days, 1),
    basis:
      deltaT === 0
        ? 'No heating required at the planned outdoor temperature'
        : unlimitedPiped
          ? `Piped gas keeps flowing and your blower runs on backup power, so heating is not fuel-limited`
          : `${contributions.length ? contributions.join(' + ') : '0 MJ usable'} ÷ ${round(perDayMJ, 1)} MJ/day to hold ${indoor}°C against ${dwelling.outdoorTempC}°C (${dwelling.insulation} insulation${zoneNote})`,
    blocker,
  }
}

function sanitationEndurance(needs: HouseholdNeeds, availability: Availability): ResourceEndurance {
  const perDay = needs.peopleCount * SANITATION_USES_PER_PERSON_DAY.value
  const canManage = hasCapability(availability, 'manage-waste')
  const uses = canManage ? availability.sanitationUses : 0
  const days = daysOf(uses, perDay)

  return {
    resource: 'sanitation',
    label: LABEL.sanitation,
    days: round(days, 1),
    basis: canManage
      ? `${availability.sanitationUses} person-uses ÷ ${round(perDay, 1)}/day for ${needs.peopleCount} people`
      : 'No waste management method recorded',
    blocker: canManage
      ? undefined
      : 'Without municipal sewer and no waste system, sanitation fails within a day. This is the gap most households miss.',
  }
}

function medicalEndurance(members: Member[], availability: Availability): ResourceEndurance {
  // Only members who actually depend on medication constrain this.
  const dependent = members.filter((m) => m.medications.length > 0)
  if (dependent.length === 0) {
    return {
      resource: 'medical',
      label: LABEL.medical,
      days: Infinity,
      basis: 'No household member depends on prescription medication',
    }
  }

  let worstDays = Infinity
  let worstName = ''
  for (const m of dependent) {
    const days = availability.medicationDays[m.id] ?? 0
    if (days < worstDays) {
      worstDays = days
      worstName = m.name
    }
  }

  return {
    resource: 'medical',
    label: LABEL.medical,
    days: round(worstDays, 1),
    basis: `Shortest prescription supply in the household — ${worstName} at ${round(worstDays, 1)} days`,
    advice: medicationAdvice(),
  }
}

/* ---------- Entry point ---------- */

/**
 * Compute endurance across every resource.
 *
 * `targetDays` only determines which resources are reported as shortfalls; it
 * never changes the endurance figures themselves, which are facts about what
 * the household holds.
 */
export function computeEndurance(
  members: Member[],
  needs: HouseholdNeeds,
  availability: Availability,
  dwelling: DwellingProfile,
  targetDays: number,
): EnduranceResult {
  const resources: ResourceEndurance[] = [
    waterEndurance(needs, availability, dwelling),
    foodEndurance(needs, availability),
    powerEndurance(availability, dwelling),
    heatEndurance(availability, dwelling),
    sanitationEndurance(needs, availability),
    medicalEndurance(members, availability),
  ].sort((a, b) => a.days - b.days || CRITICALITY[a.resource] - CRITICALITY[b.resource])

  const limiting = resources[0]
  const shortfalls = resources.filter((r) => r.days < targetDays)

  return {
    days: limiting.days,
    limitedBy: limiting.resource,
    resources,
    shortfalls,
    basis: `${resources.length} resources assessed; ${limiting.label.toLowerCase()} runs out first at ${limiting.days} days against a ${targetDays}-day target`,
  }
}

/**
 * Whether storage alone can reach the target for a given resource, or whether
 * the household needs a different strategy entirely.
 *
 * This is the advice that distinguishes the product: telling someone to buy
 * 1,500 L of water containers for a 90-day target is bad guidance, because the
 * mass alone defeats a normal home.
 */
export function strategyGapFor(
  resource: ResourceEndurance,
  targetDays: number,
): { reachableByStorage: boolean; advice?: StrategyAdvice } {
  if (!resource.advice) return { reachableByStorage: true }
  return {
    reachableByStorage: resource.advice.feasibleDays >= targetDays,
    advice: resource.advice,
  }
}
