/**
 * Preparedness tiers, and the physical limits that make them non-linear.
 *
 * The central insight of this product: 72 hours to 90 days is not one ramp of
 * "buy more stuff". Each resource hits a point where storage stops working and
 * the strategy has to change — because water weighs a kilogram a litre, because
 * fire codes cap how much gasoline may be kept in a home, because pharmacies
 * will not dispense a year of insulin.
 *
 * Checklist apps miss this and tell a family to keep buying jugs. A tool worth
 * paying for says "storage cannot get you to 90 days; you need a water source."
 */

import type { Coefficient } from './constants'

/* ---------- Tiers ---------- */

export type TargetTier = {
  id: string
  /** Short label for compact UI. */
  label: string
  days: number
  /** What this tier represents, in plain language. */
  name: string
  /** Why this tier exists, and what event class it covers. */
  rationale: string
}

export const TARGET_TIERS: readonly TargetTier[] = [
  {
    id: '72h',
    label: '72h',
    days: 3,
    name: 'Baseline',
    rationale:
      'The floor every emergency agency recommends. Covers the great majority of storms and outages, where help arrives within a few days.',
  },
  {
    id: '2w',
    label: '2 weeks',
    days: 14,
    name: 'Regional event',
    rationale:
      'What a serious regional disruption actually demands — ice storm, hurricane, extended grid failure. Guidance has shifted toward two weeks for good reason.',
  },
  {
    id: '30d',
    label: '30 days',
    days: 30,
    name: 'Self-reliant household',
    rationale:
      'A month without resupply. Reachable with a rotating pantry and stored water, and the point where most households stop being a burden on emergency services.',
  },
  {
    id: '60d',
    label: '60 days',
    days: 60,
    name: 'Extended isolation',
    rationale:
      'Where storage starts to fight back. Water becomes a tonne of mass and fuel exceeds what may legally be kept at home.',
  },
  {
    id: '90d',
    label: '90 days',
    days: 90,
    name: 'Infrastructure substitution',
    rationale:
      'You are no longer storing a supply, you are replacing a utility. Requires a water source, generation rather than stored fuel, and long-term food storage.',
  },
  {
    id: '180d',
    label: '6 months',
    days: 180,
    name: 'Seasonal independence',
    rationale:
      'Spans a full heating season. Demands production and renewal, not accumulation.',
  },
  {
    id: '365d',
    label: '1 year',
    days: 365,
    name: 'Full self-sufficiency',
    rationale:
      'Food production, water security and a generation system. A different undertaking from preparedness — this is a change in how the household lives.',
  },
] as const

export type TargetId = (typeof TARGET_TIERS)[number]['id']

export function tierById(id: string): TargetTier | undefined {
  return TARGET_TIERS.find((t) => t.id === id)
}

export function tierForDays(days: number): TargetTier {
  // The highest tier whose duration is fully covered.
  let matched = TARGET_TIERS[0]
  for (const tier of TARGET_TIERS) {
    if (days >= tier.days) matched = tier
  }
  return matched
}

/** The next tier up, for "what would it take to reach the next level" prompts. */
export function nextTier(id: string): TargetTier | undefined {
  const index = TARGET_TIERS.findIndex((t) => t.id === id)
  return index >= 0 ? TARGET_TIERS[index + 1] : undefined
}

/* ---------- Practical storage limits ---------- */

/**
 * The point at which storing more stops being realistic. These are the numbers
 * that make the tiers non-linear, and they are physical or legal rather than
 * matters of taste.
 */
export const STORAGE_LIMITS = {
  /**
   * Water weighs 1 kg/L. 600 L is 600 kg — roughly four full bathtubs, or more
   * than most basement floors and shelving were built to carry in one spot.
   * Beyond this, households need a source rather than a reservoir.
   */
  waterLitres: {
    value: 600,
    unit: 'L',
    source: 'Practical limit — 600 L is 600 kg of mass and roughly 0.6 m³',
    confidence: 'estimated',
    range: [300, 1200],
    note: 'Higher with a cistern or pool; far lower in an apartment.',
  },

  /**
   * Residential gasoline storage is capped by fire code in most North American
   * jurisdictions, commonly around 25 US gallons. Stabilised fuel also degrades
   * within about a year, so a large standing reserve rotates badly.
   */
  gasolineLitres: {
    value: 95,
    unit: 'L',
    source: 'Common residential fire-code limit (~25 US gal); varies locally',
    confidence: 'estimated',
    range: [20, 150],
    note: 'Check local code. This is a legal ceiling, not just a practical one.',
  },

  /** Propane cylinders are bulky and also code-limited for indoor storage. */
  propaneKg: {
    value: 45,
    unit: 'kg',
    source: 'Roughly five 20 lb cylinders; above this needs a bulk tank',
    confidence: 'estimated',
    range: [9, 180],
  },

  /**
   * Firewood is the exception that scales. Several cords are ordinary for a
   * rural household, which is why wood heat reaches 90+ days where stored
   * liquid fuel cannot.
   */
  woodCords: {
    value: 8,
    unit: 'cords',
    source: 'Practical — a large but ordinary domestic woodpile',
    confidence: 'estimated',
    range: [1, 20],
    note: 'Needs covered outdoor space. Not available to apartment dwellers.',
  },

  /**
   * Pharmacies will not dispense beyond 30–90 days, and most of these drugs
   * cannot be stockpiled at all. This is a hard cap that money does not move.
   */
  medicationDays: {
    value: 90,
    unit: 'days',
    source: 'Typical maximum dispensing interval; insurance often limits to 30',
    confidence: 'established',
    range: [30, 100],
    note: 'Refrigerated drugs such as insulin are further limited by cold chain.',
  },
} as const satisfies Record<string, Coefficient>

/* ---------- Strategy ---------- */

/**
 * How a household meets a resource need. The progression is the product's
 * core advice: as the target lengthens, each resource moves down this list.
 */
export type Strategy =
  /** Keep a quantity on hand. Works for short targets. */
  | 'storage'
  /** Renew from a source — rain capture, a well, surface water plus treatment. */
  | 'source-and-treat'
  /** Generate rather than store — solar instead of jerry cans. */
  | 'generation'
  /** Grow or raise it. */
  | 'production'
  /** Cannot be solved by acquiring more; needs a plan, not a purchase. */
  | 'constrained'

export const STRATEGY_LABEL: Record<Strategy, string> = {
  storage: 'Store it',
  'source-and-treat': 'Source and treat',
  generation: 'Generate it',
  production: 'Produce it',
  constrained: 'Cannot be stockpiled',
}

export type StrategyAdvice = {
  strategy: Strategy
  /** Days this approach can realistically cover for this household. */
  feasibleDays: number
  /** Why the limit exists. */
  reason: string
  /** What to do once the target exceeds feasibleDays. */
  beyond: string
}

/**
 * How many days of water a household can realistically *store*, given its own
 * consumption. This is deliberately a function of household size: 600 L is
 * three months for one person and five weeks for a family of five.
 */
export function waterStorageAdvice(dailyWaterL: number): StrategyAdvice {
  const feasibleDays = dailyWaterL > 0 ? STORAGE_LIMITS.waterLitres.value / dailyWaterL : Infinity
  return {
    strategy: 'storage',
    feasibleDays,
    reason: `Water weighs 1 kg per litre. Storing more than ${STORAGE_LIMITS.waterLitres.value} L means over ${STORAGE_LIMITS.waterLitres.value} kg of mass and roughly ${(STORAGE_LIMITS.waterLitres.value / 1000).toFixed(1)} m³ of space, which most homes cannot carry in one place.`,
    beyond:
      'Beyond this, you need a renewable source rather than a reservoir: rain capture, a well, or nearby surface water with filtration and purification rated for the volume.',
  }
}

/**
 * How many days a generator can run on legally storable fuel.
 * `dailyKwh` is the household's essential electrical load.
 */
export function generatorFuelAdvice(dailyKwh: number, litresPerKwh: number): StrategyAdvice {
  const dailyLitres = dailyKwh * litresPerKwh
  const feasibleDays = dailyLitres > 0 ? STORAGE_LIMITS.gasolineLitres.value / dailyLitres : Infinity
  return {
    strategy: 'storage',
    feasibleDays,
    reason: `Residential gasoline storage is commonly capped near ${STORAGE_LIMITS.gasolineLitres.value} L by fire code, and even stabilised fuel degrades within about a year.`,
    beyond:
      'Beyond this, the answer is generation rather than storage — solar with battery capacity sized to your essential load. Stored fuel cannot reach 90 days safely or legally.',
  }
}

/** Medication is the resource money cannot fix. */
export function medicationAdvice(): StrategyAdvice {
  return {
    strategy: 'constrained',
    feasibleDays: STORAGE_LIMITS.medicationDays.value,
    reason:
      'Pharmacies will not dispense beyond 30–90 days, insurance frequently limits refills to 30, and refrigerated drugs are further limited by cold chain.',
    beyond:
      'This cannot be closed by buying more. It needs a plan: talk to the prescriber about an emergency supply, document the regimen for a substitute provider, and arrange cold storage that survives an outage.',
  }
}
