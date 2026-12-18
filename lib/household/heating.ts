/**
 * Heating: sources, availability, and the physics that catches people out.
 *
 * Households layer their heating — a heat pump with an electric furnace, a wood
 * stove and portable propane is entirely ordinary — and in an outage the
 * backups are the whole point. So this is a list, not a single value.
 *
 * Beyond that, several things decide whether heat actually materialises, and a
 * naive model gets all of them wrong:
 *
 *  - "Needs electricity" is not binary. An electric furnace draws 10-20 kW and
 *    no portable generator carries it. An oil furnace blower draws 0.7 kW and a
 *    small generator runs it fine.
 *  - Motors surge on startup. A 3.5 kW generator cannot start a 3.5 kW heat
 *    pump, which is the most common generator-sizing mistake there is.
 *  - Propane has to vaporise to burn, and small cylinders stop delivering in
 *    deep cold — precisely when the heat is needed.
 *  - Green firewood is about half the usable energy of seasoned, because the
 *    fire spends itself boiling off water.
 *  - Nobody heats the whole house in an emergency. Retreating to one room cuts
 *    demand by two-thirds or more, and is the highest-leverage thing a
 *    household can do.
 *  - Unvented combustion indoors kills people every winter.
 */

import type { Capability } from '@/lib/engine/supply'

/* ---------- Fuels ---------- */

export type HeatFuel =
  | 'electricity'
  | 'wood'
  | 'pellets'
  | 'propane'
  | 'kerosene'
  | 'heating-oil'
  | 'natural-gas'

/**
 * Piped utilities, which usually survive a power outage because they are a
 * separate network. Natural gas kept flowing through most major North American
 * grid failures; it is interrupted by earthquakes, deliberate shutoff, or
 * damage, not by the lights going out.
 *
 * Consequence worth stating plainly: a gas furnace plus a small generator for
 * the blower is one of the strongest outage heating setups available, and far
 * better than it intuitively seems.
 */
export const PIPED_FUELS: HeatFuel[] = ['natural-gas']

export function isPiped(fuel: HeatFuel): boolean {
  return PIPED_FUELS.includes(fuel)
}

/* ---------- Source definitions ---------- */

export type HeatSourceType =
  | 'heat-pump'
  | 'electric-furnace'
  | 'electric-baseboard'
  | 'oil-furnace'
  | 'gas-furnace'
  | 'propane-furnace'
  | 'wood-stove'
  | 'wood-fireplace'
  | 'pellet-stove'
  | 'propane-portable'
  | 'kerosene-portable'

export type HeatSourceSpec = {
  label: string
  fuel: HeatFuel
  /** Continuous electrical draw while running, kW. */
  typicalDrawKw: number
  /**
   * Startup surge as a multiple of running draw.
   *
   * Induction motors and compressors pull locked-rotor current for a second or
   * two. Sizing a generator to the running figure alone is why so many people
   * discover in an outage that their generator trips instead of starting the
   * furnace.
   */
  surgeMultiplier: number
  /** Fraction of fuel energy delivered as useful heat. */
  efficiency: number
  /** Burns fuel indoors without a flue. Carbon monoxide risk. */
  unvented: boolean
  /** Output degrades below this outdoor temperature, °C. */
  deratesBelowC?: number
  /** Why it degrades, shown to the user. */
  deratingNote?: string
  /** Engine capability unlocked when usable off-grid. */
  capability?: Capability
  note: string
}

export const HEAT_SOURCES: Record<HeatSourceType, HeatSourceSpec> = {
  'heat-pump': {
    label: 'Heat pump',
    fuel: 'electricity',
    typicalDrawKw: 3.5,
    surgeMultiplier: 3,
    efficiency: 3,
    unvented: false,
    deratesBelowC: -15,
    deratingNote:
      'Output falls as it gets colder. Below roughly -15 °C many air-source units can no longer extract useful heat and switch to resistance backup, which is the large electrical load you cannot run from a generator.',
    note: 'Grid power only. Needs about 3.5 kW running and three times that to start the compressor.',
  },
  'electric-furnace': {
    label: 'Electric furnace',
    fuel: 'electricity',
    typicalDrawKw: 15,
    surgeMultiplier: 1.2,
    efficiency: 1,
    unvented: false,
    note: 'Draws 10-20 kW. No portable generator will run this — it needs grid power or a large standby unit.',
  },
  'electric-baseboard': {
    label: 'Electric baseboard',
    fuel: 'electricity',
    typicalDrawKw: 6,
    surgeMultiplier: 1,
    efficiency: 1,
    unvented: false,
    note: 'Whole-home baseboard load is far beyond a portable generator, though a single room at 1-1.5 kW may be feasible.',
  },
  'oil-furnace': {
    label: 'Oil furnace',
    fuel: 'heating-oil',
    typicalDrawKw: 0.7,
    surgeMultiplier: 2.5,
    efficiency: 0.85,
    unvented: false,
    capability: 'heat-with-oil',
    note: 'Burner and blower need about 0.7 kW running, more to start. A modest generator runs it if the tank has oil.',
  },
  'gas-furnace': {
    label: 'Natural gas furnace',
    fuel: 'natural-gas',
    typicalDrawKw: 0.5,
    surgeMultiplier: 2.5,
    efficiency: 0.9,
    unvented: false,
    note: 'Gas normally keeps flowing in a power outage. Add a small generator for the blower and this is one of the best setups you can have.',
  },
  'propane-furnace': {
    label: 'Propane furnace',
    fuel: 'propane',
    typicalDrawKw: 0.5,
    surgeMultiplier: 2.5,
    efficiency: 0.9,
    unvented: false,
    capability: 'heat-with-propane',
    note: 'About 0.5 kW for the blower. A small generator covers it, and a bulk tank vaporises far better than cylinders in cold.',
  },
  'wood-stove': {
    label: 'Wood stove or insert',
    fuel: 'wood',
    typicalDrawKw: 0,
    surgeMultiplier: 1,
    efficiency: 0.7,
    unvented: false,
    capability: 'heat-with-wood',
    note: 'No electricity at all, and unaffected by cold. The most dependable heat in a long outage.',
  },
  'wood-fireplace': {
    label: 'Open fireplace',
    fuel: 'wood',
    typicalDrawKw: 0,
    surgeMultiplier: 1,
    efficiency: 0.1,
    unvented: false,
    capability: 'heat-with-wood',
    note: 'No electricity needed, but roughly 10% efficient. An open fireplace frequently loses more household heat up the chimney than it delivers.',
  },
  'pellet-stove': {
    label: 'Pellet stove',
    fuel: 'pellets',
    typicalDrawKw: 0.25,
    surgeMultiplier: 2,
    efficiency: 0.75,
    unvented: false,
    capability: 'heat-with-pellets',
    note: 'Efficient and clean, but the auger and fan need about 0.25 kW. With no power at all it does not run.',
  },
  'propane-portable': {
    label: 'Portable propane heater',
    fuel: 'propane',
    typicalDrawKw: 0,
    surgeMultiplier: 1,
    efficiency: 0.95,
    unvented: true,
    deratesBelowC: -10,
    deratingNote:
      'Propane must vaporise to burn, and a 20 lb cylinder has little surface area to do it. In deep cold the cylinder frosts and output collapses — the colder it gets, the less heat you actually get. A larger tank, or keeping cylinders warmer, helps considerably.',
    capability: 'heat-with-propane',
    note: 'No electricity needed. Indoor-rated models only, and it consumes room oxygen while producing carbon monoxide.',
  },
  'kerosene-portable': {
    label: 'Portable kerosene heater',
    fuel: 'kerosene',
    typicalDrawKw: 0,
    surgeMultiplier: 1,
    efficiency: 0.9,
    unvented: true,
    capability: 'heat-with-kerosene',
    note: 'No electricity needed and unaffected by cold, but needs ventilation and produces carbon monoxide.',
  },
}

export type HeatSource = {
  id: string
  type: HeatSourceType
  /** Main heat for the home. Display ordering only. */
  isPrimary: boolean
  /** Overrides typical draw when the user knows their own figure. */
  drawKwOverride?: number
}

export function drawKwOf(source: HeatSource): number {
  return source.drawKwOverride ?? HEAT_SOURCES[source.type].typicalDrawKw
}

export function surgeKwOf(source: HeatSource): number {
  return drawKwOf(source) * HEAT_SOURCES[source.type].surgeMultiplier
}

/* ---------- Zone heating ---------- */

/**
 * Heating the whole dwelling versus retreating to part of it.
 *
 * This is the highest-leverage decision in cold-weather preparedness and costs
 * nothing. Closing doors, hanging blankets over openings and living in one
 * well-chosen room cuts demand dramatically, because heat loss scales with the
 * surface area you are trying to keep warm.
 *
 * The factors are deliberately conservative — a retreat room is not perfectly
 * isolated, and it loses heat to the unheated parts of the house as well as
 * outdoors.
 */
export type HeatingZone = 'whole-home' | 'main-floor' | 'single-room'

export const ZONE_FACTOR: Record<HeatingZone, number> = {
  'whole-home': 1,
  'main-floor': 0.6,
  'single-room': 0.35,
}

export const ZONE_LABEL: Record<HeatingZone, string> = {
  'whole-home': 'Heat the whole home',
  'main-floor': 'Heat the main floor only',
  'single-room': 'Retreat to one room',
}

export const ZONE_NOTE: Record<HeatingZone, string> = {
  'whole-home': 'Most comfortable, and by far the most fuel. Rarely the right choice in a long outage.',
  'main-floor': 'Close off bedrooms and the basement. Roughly 40% less heat needed.',
  'single-room':
    'Live and sleep in one insulated room with doors closed and openings covered. Around a third of whole-home demand, and it costs nothing to do.',
}

/* ---------- Wood condition ---------- */

/**
 * Seasoning matters more than species.
 *
 * Green wood is 45-50% water by weight and the fire spends much of its energy
 * boiling that off, so usable heat is roughly halved. It also deposits creosote,
 * which is how chimney fires start — the failure mode is worse than merely
 * inefficient.
 */
export type WoodCondition = 'seasoned' | 'partly-seasoned' | 'green'

export const WOOD_CONDITION_FACTOR: Record<WoodCondition, number> = {
  seasoned: 1,
  'partly-seasoned': 0.75,
  green: 0.5,
}

export const WOOD_CONDITION_LABEL: Record<WoodCondition, string> = {
  seasoned: 'Seasoned — dried 12+ months, under 20% moisture',
  'partly-seasoned': 'Partly seasoned — one summer, or uncertain',
  green: 'Green — recently cut',
}

/* ---------- Availability ---------- */

export type HeatSourceStatus = {
  source: HeatSource
  spec: HeatSourceSpec
  drawKw: number
  surgeKw: number
  /** Usable with the grid up. */
  availableOnGrid: boolean
  /** Usable with the grid down, given backup power. */
  availableOffGrid: boolean
  /** Runs continuously but could not be started from backup power. */
  surgeLimited: boolean
  /** Degraded by the planned outdoor temperature. */
  coldDerated: boolean
  /** Why it is unavailable or impaired. */
  reason?: string
}

export type HeatingContext = {
  /** Continuous backup output, kW. */
  backupPowerKw: number
  /** Outdoor temperature being planned for, °C. */
  outdoorTempC: number
  /** Whether piped gas is assumed to keep flowing. */
  pipedGasAvailable?: boolean
}

/**
 * Which sources work, and honestly why not when they do not.
 *
 * Startup surge is treated as disqualifying rather than a footnote: a source
 * that cannot be started is not a source, however modest its running draw.
 */
export function heatSourceStatus(
  sources: HeatSource[],
  context: HeatingContext,
): HeatSourceStatus[] {
  const { backupPowerKw, outdoorTempC } = context

  return sources.map((source) => {
    const spec = HEAT_SOURCES[source.type]
    const drawKw = drawKwOf(source)
    const surgeKw = surgeKwOf(source)
    const coldDerated = spec.deratesBelowC !== undefined && outdoorTempC < spec.deratesBelowC

    // Piped gas with no electrical requirement keeps working regardless.
    const pipedOk = !isPiped(spec.fuel) || context.pipedGasAvailable !== false

    if (drawKw === 0) {
      return {
        source,
        spec,
        drawKw,
        surgeKw,
        availableOnGrid: true,
        availableOffGrid: pipedOk,
        surgeLimited: false,
        coldDerated,
        reason: !pipedOk
          ? 'Piped gas is assumed interrupted in this scenario.'
          : coldDerated
            ? spec.deratingNote
            : undefined,
      }
    }

    const runCovered = backupPowerKw >= drawKw
    const startCovered = backupPowerKw >= surgeKw
    const available = pipedOk && runCovered && startCovered

    let reason: string | undefined
    if (!pipedOk) {
      reason = 'Piped gas is assumed interrupted in this scenario.'
    } else if (!runCovered) {
      reason =
        backupPowerKw <= 0
          ? `Needs ${drawKw} kW and you have no backup power recorded.`
          : `Needs ${drawKw} kW but your backup power provides ${backupPowerKw} kW.`
    } else if (!startCovered) {
      reason = `Runs on ${drawKw} kW but needs about ${round1(surgeKw)} kW to start, and your backup provides ${backupPowerKw} kW. It would trip the generator rather than start.`
    } else if (coldDerated) {
      reason = spec.deratingNote
    }

    return {
      source,
      spec,
      drawKw,
      surgeKw,
      availableOnGrid: true,
      availableOffGrid: available,
      surgeLimited: pipedOk && runCovered && !startCovered,
      coldDerated,
      reason,
    }
  })
}

/** Heat capabilities the home provides off-grid. */
export function heatingCapabilities(
  sources: HeatSource[],
  context: HeatingContext,
): Partial<Record<Capability, 'working'>> {
  const result: Partial<Record<Capability, 'working'>> = {}
  for (const status of heatSourceStatus(sources, context)) {
    if (status.availableOffGrid && status.spec.capability) {
      result[status.spec.capability] = 'working'
    }
  }
  return result
}

/**
 * Effective efficiency for a fuel, using the best appliance that can actually
 * burn it off-grid, derated for cold where the source degrades.
 *
 * Returns undefined when nothing can burn the fuel — which is how stranded fuel
 * gets reported rather than silently credited.
 */
export function efficiencyForFuel(
  sources: HeatSource[],
  context: HeatingContext,
  fuel: HeatFuel,
): number | undefined {
  const candidates = heatSourceStatus(sources, context)
    .filter((s) => s.availableOffGrid && s.spec.fuel === fuel)
    .map((s) => {
      // Cold derating is applied as a blunt output penalty. For propane in deep
      // cold this is generous if anything — vaporisation can fail outright.
      const penalty = s.coldDerated ? 0.5 : 1
      return s.spec.efficiency * penalty
    })
  return candidates.length ? Math.max(...candidates) : undefined
}

/** True when nothing produces heat without the grid. */
export function hasNoOffGridHeat(sources: HeatSource[], context: HeatingContext): boolean {
  if (sources.length === 0) return true
  return !heatSourceStatus(sources, context).some((s) => s.availableOffGrid)
}

/* ---------- Safety ---------- */

export type HeatingRisk = {
  severity: 'critical' | 'high' | 'elevated'
  title: string
  detail: string
}

/**
 * Safety problems in the heating setup.
 *
 * Carbon monoxide is first because it is the one that kills. People die every
 * winter running unvented heaters indoors during outages, and a detector is
 * both cheap and the only reliable warning — CO is odourless and the early
 * symptoms are indistinguishable from being cold and tired.
 */
export function heatingRisks(
  sources: HeatSource[],
  context: HeatingContext,
  options: { hasCODetector: boolean; indoorTargetC: number },
): HeatingRisk[] {
  const risks: HeatingRisk[] = []
  const statuses = heatSourceStatus(sources, context)
  const unvented = statuses.filter((s) => s.spec.unvented)

  if (unvented.length > 0 && !options.hasCODetector) {
    risks.push({
      severity: 'critical',
      title: 'No carbon monoxide detector',
      detail: `You rely on ${unvented
        .map((s) => s.spec.label.toLowerCase())
        .join(' and ')}, which burns fuel indoors without a flue. Carbon monoxide has no smell and its early symptoms look exactly like being cold and tired. A battery or plug-in detector with battery backup is the only reliable warning. This is the cheapest life-saving item in household preparedness.`,
    })
  }

  if (unvented.length > 0) {
    risks.push({
      severity: 'high',
      title: 'Unvented heating needs ventilation',
      detail:
        'Unvented heaters consume room oxygen as they burn. Keep a window cracked, never run one while asleep unless it is rated and certified for it, and never use a propane or charcoal barbecue indoors under any circumstances.',
    })
  }

  if (hasNoOffGridHeat(sources, context)) {
    risks.push({
      severity: 'critical',
      title: 'No heat without the grid',
      detail:
        'Nothing you have produces heat in an outage. In sustained cold this is the most serious gap a household can have — below about 4 °C indoors the plumbing itself starts to fail, and the damage outlasts the outage.',
    })
  }

  const surgeBlocked = statuses.filter((s) => s.surgeLimited)
  if (surgeBlocked.length > 0) {
    risks.push({
      severity: 'high',
      title: 'Backup power cannot start your heating',
      detail: `${surgeBlocked
        .map((s) => s.spec.label)
        .join(' and ')} would run within your backup capacity but cannot be started by it. Motors draw several times their running current for a moment at startup, and the generator trips instead. Sizing to the running figure alone is the most common generator mistake.`,
    })
  }

  const derated = statuses.filter((s) => s.coldDerated && s.availableOffGrid)
  for (const s of derated) {
    risks.push({
      severity: 'elevated',
      title: `${s.spec.label} degrades at ${context.outdoorTempC} °C`,
      detail: s.spec.deratingNote ?? 'Output falls in cold weather.',
    })
  }

  if (options.indoorTargetC < 4) {
    risks.push({
      severity: 'high',
      title: 'Indoor target risks frozen plumbing',
      detail:
        'Below about 4 °C, pipes freeze and burst. The water damage typically costs far more than the heat saved. If you cannot hold above that, drain the system instead.',
    })
  }

  return risks
}

/* ---------- Helpers ---------- */

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

let seq = 0
export function newHeatSourceId(): string {
  seq += 1
  return `heat-${Date.now().toString(36)}-${seq.toString(36)}`
}
