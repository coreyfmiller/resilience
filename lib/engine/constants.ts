/**
 * Sourced coefficients.
 *
 * Every number the engine uses lives here with its provenance attached. If a
 * figure cannot be traced to a source it does not belong in this file, because
 * the defensibility of the output is the product.
 *
 * Confidence levels:
 *  - `established` — a published figure from a named authority, used as given.
 *  - `derived`     — arithmetic from established physical constants.
 *  - `estimated`   — a planning figure with real spread. `range` is not
 *                    decoration; these vary by house, climate and equipment,
 *                    and the UI should present them as approximate.
 *
 * NOTE: figures marked `established` reflect widely published emergency
 * planning guidance. Verify each against its primary document before launch —
 * these inform purchasing decisions and must not be approximately right.
 */

export type Confidence = 'established' | 'derived' | 'estimated'

export type Coefficient = {
  value: number
  unit: string
  source: string
  confidence: Confidence
  /** Plausible low/high bounds, where the figure genuinely varies. */
  range?: readonly [number, number]
  note?: string
}

/* ---------- Water ---------- */

/**
 * Both US and Canadian guidance land in the same place by different routes:
 * FEMA says one gallon (3.79 L) per person per day covering drinking and
 * sanitation; PHAC splits it as 2 L drinking plus 2 L preparation and hygiene.
 * Modelling the split matters because they are not equally compressible — under
 * hard rationing hygiene water can be cut, drinking water cannot.
 */
export const WATER_DRINKING_ADULT: Coefficient = {
  value: 2,
  unit: 'L/person/day',
  source: 'Public Health Agency of Canada, Get Prepared — Emergency Water Supply',
  confidence: 'established',
  range: [1.5, 3],
  note: 'Rises materially with heat, exertion, pregnancy or nursing.',
}

export const WATER_HYGIENE_ADULT: Coefficient = {
  value: 2,
  unit: 'L/person/day',
  source: 'PHAC Get Prepared; FEMA Ready.gov (1 US gal/person/day total)',
  confidence: 'established',
  range: [1, 4],
  note: 'Compressible under rationing. Excludes laundry and bathing.',
}

/**
 * Scaling factors relative to an adult. Children need less by mass but more per
 * kilogram; infants are dominated by formula preparation, which also requires
 * water to be safe to drink.
 */
export const WATER_ROLE_FACTOR = {
  adult: 1,
  senior: 1,
  child: 0.75,
  infant: 0.5,
  pet: 0,
} as const

/**
 * Dogs need roughly 50–60 mL per kg of body weight per day; cats somewhat more
 * per kg but far less in absolute terms. Pets are modelled by mass rather than
 * a flat allowance because a 4 kg cat and a 40 kg dog differ tenfold.
 */
export const WATER_PET_PER_KG: Coefficient = {
  value: 0.055,
  unit: 'L/kg/day',
  source: 'Veterinary maintenance fluid guidance (50–60 mL/kg/day, dogs)',
  confidence: 'established',
  range: [0.04, 0.07],
}

/** Fallback mass when a pet's weight is unknown, so the figure is never zero. */
export const PET_ASSUMED_KG: Coefficient = {
  value: 20,
  unit: 'kg',
  source: 'Assumption — median mid-size dog',
  confidence: 'estimated',
  range: [4, 45],
  note: 'Ask the user for pet weight; this is a placeholder that will be wrong.',
}

/* ---------- Food ---------- */

/**
 * Dietary Reference Intake estimated energy requirements vary by age, sex and
 * activity — roughly 1,800 kcal for a sedentary adult woman to 2,600 for an
 * active adult man. The member model currently records age and role but not
 * sex, so these are sex-neutral midpoints.
 *
 * Known precision limit: adding sex to the member model would tighten these
 * by roughly ±15%. Logged in the README as a follow-up.
 */
export const KCAL_BY_ROLE: Record<string, Coefficient> = {
  adult: {
    value: 2200,
    unit: 'kcal/day',
    source: 'IOM/NASEM Dietary Reference Intakes, estimated energy requirement',
    confidence: 'established',
    range: [1800, 2600],
    note: 'Sex-neutral midpoint. Sheltering lowers this; manual labour raises it.',
  },
  senior: {
    value: 1900,
    unit: 'kcal/day',
    source: 'IOM/NASEM DRI, adults 70+',
    confidence: 'established',
    range: [1600, 2200],
  },
  child: {
    value: 1800,
    unit: 'kcal/day',
    source: 'IOM/NASEM DRI, ages 4–13',
    confidence: 'established',
    range: [1200, 2200],
    note: 'Wide band — a 4-year-old and a 13-year-old differ substantially.',
  },
  infant: {
    value: 700,
    unit: 'kcal/day',
    source: 'IOM/NASEM DRI, ages 0–3',
    confidence: 'established',
    range: [450, 1000],
  },
  pet: {
    value: 0,
    unit: 'kcal/day',
    source: 'Tracked separately as pet food, not human calories',
    confidence: 'derived',
  },
}

/**
 * A commonly used emergency planning round number, kept separate from the DRI
 * figures so it is never mistaken for a nutritional requirement.
 */
export const KCAL_PLANNING_FIGURE: Coefficient = {
  value: 2000,
  unit: 'kcal/person/day',
  source: 'Common emergency planning convention (FEMA, Red Cross)',
  confidence: 'established',
  note: 'For rough sizing only. Prefer per-member DRI figures when available.',
}

/* ---------- Electricity ---------- */

/**
 * Portable gasoline generators are inefficient at the partial loads households
 * actually run. Published consumption implies roughly 0.3–0.6 L/kWh depending
 * on unit size and load factor; running a 3.5 kW set at 25% load sits near the
 * bad end. Inverter generators do better.
 */
export const GENERATOR_FUEL_PER_KWH: Coefficient = {
  value: 0.45,
  unit: 'L/kWh',
  source: 'Derived from portable generator rated consumption at 50% load',
  confidence: 'estimated',
  range: [0.3, 0.6],
  note: 'Worsens sharply below 25% load. Inverter sets trend to the low end.',
}

/**
 * Stabilised gasoline stored in a sealed container stays usable roughly 12
 * months; untreated gasoline degrades in 3–6 months. Relevant because stored
 * fuel is the binding constraint on generator endurance.
 */
export const GASOLINE_SHELF_LIFE_MONTHS: Coefficient = {
  value: 12,
  unit: 'months',
  source: 'Fuel stabiliser manufacturer guidance',
  confidence: 'established',
  range: [3, 24],
  note: 'Untreated: 3–6 months. Stabilised and sealed: up to 24.',
}

/** Usable fraction of a battery's nameplate capacity, allowing for depth of
 * discharge and inverter losses. LiFePO4 tolerates deep discharge; lead-acid
 * should not go below 50%. */
export const BATTERY_USABLE_FRACTION: Coefficient = {
  value: 0.8,
  unit: 'fraction',
  source: 'LiFePO4 depth-of-discharge plus ~90% inverter efficiency',
  confidence: 'derived',
  range: [0.45, 0.9],
  note: 'Use the low end for lead-acid.',
}

/* ---------- Heating ---------- */

/**
 * Energy content of fuels. Propane and wood are lower heating values, which is
 * the honest basis for appliances that vent water vapour.
 */
export const ENERGY_PER_KG_PROPANE: Coefficient = {
  value: 46.3,
  unit: 'MJ/kg',
  source: 'Lower heating value of propane',
  confidence: 'established',
}

/** A "20 lb" barbecue cylinder holds about 9.1 kg of propane when full. */
export const PROPANE_CYLINDER_20LB_KG: Coefficient = {
  value: 9.07,
  unit: 'kg',
  source: 'Nominal 20 lb cylinder fill weight',
  confidence: 'established',
  note: 'Cylinders are filled to 80% of water capacity; nominal, not measured.',
}

/**
 * A full cord of seasoned hardwood (128 cubic feet stacked) carries roughly
 * 20 million BTU. Softwood runs 40–50% lower, which is a large error if the
 * user burns spruce and the model assumes maple.
 */
export const ENERGY_PER_CORD_HARDWOOD: Coefficient = {
  value: 21_000,
  unit: 'MJ/cord',
  source: 'Seasoned hardwood at ~20 million BTU/cord',
  confidence: 'established',
  range: [12_000, 24_000],
  note: 'Softwood is 40–50% lower. Unseasoned wood is far worse still.',
}

/** Modern EPA-certified stoves run 60–80% efficient; open fireplaces are
 * roughly 10% and can be net heat-negative once draft losses are counted. */
export const WOOD_STOVE_EFFICIENCY: Coefficient = {
  value: 0.7,
  unit: 'fraction',
  source: 'EPA-certified wood stove efficiency range',
  confidence: 'established',
  range: [0.1, 0.8],
  note: 'Open fireplace ≈ 0.1 and may lose more heat than it provides.',
}

/**
 * Whole-house heat loss per degree of indoor/outdoor difference. This is the
 * single largest source of error in any heating estimate — it varies by more
 * than 3× across housing stock, and getting it right needs a blower-door test.
 * Presets are offered so the user picks a description rather than a number.
 */
export const HEAT_LOSS_W_PER_K = {
  tight: {
    value: 90,
    unit: 'W/K',
    source: 'Estimated — new build or deep-retrofit, ~140 m²',
    confidence: 'estimated',
    range: [60, 120],
  },
  average: {
    value: 180,
    unit: 'W/K',
    source: 'Estimated — typical insulated detached home, ~140 m²',
    confidence: 'estimated',
    range: [130, 230],
  },
  leaky: {
    value: 300,
    unit: 'W/K',
    source: 'Estimated — older uninsulated detached home',
    confidence: 'estimated',
    range: [230, 450],
  },
} as const satisfies Record<string, Coefficient>

/**
 * Indoor temperature to plan for. Not a comfort figure — this is the "keeping
 * the pipes intact and the occupants safe" level that emergency guidance
 * recommends retreating to.
 */
export const SHELTER_INDOOR_TARGET_C: Coefficient = {
  value: 15,
  unit: '°C',
  source: 'Emergency shelter-in-place guidance (minimum safe indoor temperature)',
  confidence: 'established',
  range: [10, 20],
  note: 'Below ~4 °C indoors, plumbing freezes and the dwelling is at risk.',
}

/* ---------- Sanitation ---------- */

/**
 * Without municipal sewer, waste handling becomes a hard constraint fast. One
 * person produces roughly one to two solid-waste events per day; a bucket
 * system needs a liner and absorbent per use.
 */
export const SANITATION_USES_PER_PERSON_DAY: Coefficient = {
  value: 1.5,
  unit: 'uses/person/day',
  source: 'Emergency sanitation planning guidance for bucket-toilet systems',
  confidence: 'estimated',
  range: [1, 3],
}

/* ---------- Registry ---------- */

/**
 * Flat registry so the UI can render a sources page without hardcoding a list,
 * and so a reviewer can audit every assumption in one place.
 */
export const ALL_COEFFICIENTS: Record<string, Coefficient> = {
  WATER_DRINKING_ADULT,
  WATER_HYGIENE_ADULT,
  WATER_PET_PER_KG,
  PET_ASSUMED_KG,
  KCAL_ADULT: KCAL_BY_ROLE.adult,
  KCAL_SENIOR: KCAL_BY_ROLE.senior,
  KCAL_CHILD: KCAL_BY_ROLE.child,
  KCAL_INFANT: KCAL_BY_ROLE.infant,
  KCAL_PLANNING_FIGURE,
  GENERATOR_FUEL_PER_KWH,
  GASOLINE_SHELF_LIFE_MONTHS,
  BATTERY_USABLE_FRACTION,
  ENERGY_PER_KG_PROPANE,
  PROPANE_CYLINDER_20LB_KG,
  ENERGY_PER_CORD_HARDWOOD,
  WOOD_STOVE_EFFICIENCY,
  SHELTER_INDOOR_TARGET_C,
  SANITATION_USES_PER_PERSON_DAY,
  HEAT_LOSS_TIGHT: HEAT_LOSS_W_PER_K.tight,
  HEAT_LOSS_AVERAGE: HEAT_LOSS_W_PER_K.average,
  HEAT_LOSS_LEAKY: HEAT_LOSS_W_PER_K.leaky,
}

/** Coefficients needing primary-source verification before launch. */
export function coefficientsNeedingVerification(): string[] {
  return Object.entries(ALL_COEFFICIENTS)
    .filter(([, c]) => c.confidence === 'estimated')
    .map(([key]) => key)
}
