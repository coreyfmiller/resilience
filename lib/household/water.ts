/**
 * Water: hidden reserves, treatment that actually works, and freezing.
 *
 * Water is the binding constraint for most households and the resource where
 * public understanding is most wrong. Three things this module exists to fix:
 *
 *  1. Most homes already hold 150-230 L of potable water in the water heater.
 *     Households do not know it is there. Finding it often doubles their water
 *     endurance for nothing, which beats any purchase advice.
 *
 *  2. A filter is not a purifier. Hollow-fibre filters remove bacteria and
 *     protozoa but not viruses, and remove no dissolved chemicals whatsoever.
 *     The widespread belief that a popular squeeze filter makes any water safe
 *     is actively dangerous after flooding or industrial contamination.
 *
 *  3. Stored water freezes. A reserve in an unheated garage becomes a block of
 *     ice in split containers during exactly the event it was bought for.
 */

/* ---------- Hidden reserves ---------- */

export type HiddenReserve = {
  id: string
  label: string
  /** Typical recoverable volume in litres. */
  litres: number
  /** Range across normal households. */
  range: [number, number]
  potable: 'yes' | 'with-treatment' | 'non-potable'
  /** How to actually get at it. */
  howTo: string
  caution?: string
}

/**
 * Water already in the building.
 *
 * Deliberately ordered by volume, because the water heater dwarfs everything
 * else and is the one people miss.
 */
export const HIDDEN_RESERVES: HiddenReserve[] = [
  {
    id: 'water-heater',
    label: 'Water heater tank',
    litres: 170,
    range: [110, 300],
    potable: 'yes',
    howTo:
      'Cut power or gas to the heater first, then close the cold inlet valve so you do not draw in contaminated supply. Open a hot tap somewhere in the house to break the vacuum, then drain from the valve at the base into clean containers. The first few litres carry sediment.',
    caution:
      'Never run an electric heater dry — switch the breaker off before draining or you will destroy the element.',
  },
  {
    id: 'plumbing',
    label: 'Water in the pipes',
    litres: 20,
    range: [8, 40],
    potable: 'yes',
    howTo:
      'Close the main shutoff to trap what is in the system, open the highest tap in the house to let air in, then collect from the lowest tap.',
  },
  {
    id: 'toilet-tanks',
    label: 'Toilet cisterns',
    litres: 24,
    range: [12, 50],
    potable: 'with-treatment',
    howTo:
      'The tank behind the bowl, not the bowl itself. Usually clean enough to treat and drink, and fine for washing and flushing as-is.',
    caution:
      'Not if you use in-tank cleaning tablets or coloured blocks. Those make it unsafe to drink at any dilution.',
  },
  {
    id: 'ice',
    label: 'Ice in the freezer',
    litres: 5,
    range: [0, 20],
    potable: 'yes',
    howTo:
      'Melts to drinkable water, and keeps the freezer cold while it does. Freezing spare containers in advance is free storage that works twice.',
  },
]

/** Total recoverable from the building, given which reserves apply. */
export function hiddenReserveLitres(
  options: { waterHeaterLitres?: number; includeToiletTanks?: boolean } = {},
): { litres: number; breakdown: { label: string; litres: number }[] } {
  const breakdown: { label: string; litres: number }[] = []

  const heater = options.waterHeaterLitres ?? HIDDEN_RESERVES[0].litres
  if (heater > 0) breakdown.push({ label: 'Water heater', litres: heater })

  breakdown.push({ label: 'Pipes', litres: HIDDEN_RESERVES[1].litres })

  if (options.includeToiletTanks) {
    breakdown.push({ label: 'Toilet cisterns', litres: HIDDEN_RESERVES[2].litres })
  }

  return { litres: breakdown.reduce((sum, b) => sum + b.litres, 0), breakdown }
}

/* ---------- Treatment ---------- */

export type Contaminant =
  | 'bacteria'
  | 'viruses'
  | 'protozoa'
  /** Cryptosporidium specifically — chlorine-resistant, which is the catch. */
  | 'crypto'
  | 'chemicals'
  | 'heavy-metals'
  | 'salt'
  | 'sediment'

export const CONTAMINANT_LABEL: Record<Contaminant, string> = {
  bacteria: 'Bacteria',
  viruses: 'Viruses',
  protozoa: 'Protozoa (Giardia)',
  crypto: 'Cryptosporidium',
  chemicals: 'Chemicals & fuel',
  'heavy-metals': 'Heavy metals',
  salt: 'Salt',
  sediment: 'Sediment & cloudiness',
}

export type TreatmentMethod =
  | 'boiling'
  | 'filter-microbial'
  | 'purifier'
  | 'chlorine-dioxide'
  | 'bleach'
  | 'uv'
  | 'distillation'
  | 'reverse-osmosis'

export type TreatmentSpec = {
  label: string
  /** What it reliably handles. */
  handles: Contaminant[]
  /** What it does not, stated plainly. */
  misses: Contaminant[]
  /** Needs electricity or fuel to run. */
  needsEnergy: boolean
  /** Throughput is limited by a consumable. */
  needsConsumable: boolean
  note: string
}

/**
 * What each method actually does.
 *
 * The important column is `misses`. Every common method has a blind spot, and
 * no single one covers everything — which is why the honest recommendation is a
 * filter plus a chemical, not one product.
 */
export const TREATMENTS: Record<TreatmentMethod, TreatmentSpec> = {
  boiling: {
    label: 'Boiling',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto'],
    misses: ['chemicals', 'heavy-metals', 'salt', 'sediment'],
    needsEnergy: true,
    needsConsumable: false,
    note: 'A rolling boil for one minute kills everything living, three minutes above 2,000 m. It removes no chemicals at all — and boiling down actually concentrates them. Costs fuel you may need for heat.',
  },
  'filter-microbial': {
    label: 'Microbial filter (0.1–0.2 micron)',
    handles: ['bacteria', 'protozoa', 'crypto', 'sediment'],
    misses: ['viruses', 'chemicals', 'heavy-metals', 'salt'],
    needsEnergy: false,
    needsConsumable: true,
    note: 'The common squeeze and pump filters. Excellent against Giardia and Cryptosporidium, and useless against viruses — they are small enough to pass straight through. This is the most widely misunderstood item in preparedness.',
  },
  purifier: {
    label: 'Water purifier (virus-rated)',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto', 'sediment'],
    misses: ['chemicals', 'heavy-metals', 'salt'],
    needsEnergy: false,
    needsConsumable: true,
    note: 'Adds virus removal to filtration, usually with finer media or an iodine stage. Check the packaging says "purifier" and names viruses — "filter" alone does not.',
  },
  'chlorine-dioxide': {
    label: 'Chlorine dioxide tablets',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto'],
    misses: ['chemicals', 'heavy-metals', 'salt', 'sediment'],
    needsEnergy: false,
    needsConsumable: true,
    note: 'Handles viruses where a filter cannot, and unlike plain chlorine it does eventually deal with Cryptosporidium — but that takes about four hours, not thirty minutes. Pre-filter cloudy water or it will not work.',
  },
  bleach: {
    label: 'Unscented household bleach',
    handles: ['bacteria', 'viruses'],
    misses: ['crypto', 'chemicals', 'heavy-metals', 'salt', 'sediment'],
    needsEnergy: false,
    needsConsumable: true,
    note: 'Two drops per litre of plain 5–6% bleach, left thirty minutes. Cheap and widely available, but Cryptosporidium shrugs it off. Bleach also degrades on the shelf — replace it yearly.',
  },
  uv: {
    label: 'UV pen',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto'],
    misses: ['chemicals', 'heavy-metals', 'salt', 'sediment'],
    needsEnergy: true,
    needsConsumable: false,
    note: 'Fast and thorough on clear water. Needs batteries and will not work in cloudy water, because the shadow of a particle is enough to shield a pathogen.',
  },
  distillation: {
    label: 'Distillation',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto', 'heavy-metals', 'salt', 'sediment'],
    misses: ['chemicals'],
    needsEnergy: true,
    needsConsumable: false,
    note: 'The most thorough option and the only practical answer to salt water. Very fuel-hungry and slow. Some solvents boil below water and carry over, so it is not a universal chemical fix.',
  },
  'reverse-osmosis': {
    label: 'Reverse osmosis',
    handles: ['bacteria', 'viruses', 'protozoa', 'crypto', 'chemicals', 'heavy-metals', 'salt', 'sediment'],
    misses: [],
    needsEnergy: true,
    needsConsumable: true,
    note: 'The only method that handles effectively everything, which is why it is the answer for chemical contamination. Needs pressure, wastes a good share of the input, and membranes are expensive.',
  },
}

/** Contaminants a set of methods leaves untreated. */
export function uncoveredContaminants(methods: TreatmentMethod[]): Contaminant[] {
  const all: Contaminant[] = [
    'bacteria',
    'viruses',
    'protozoa',
    'crypto',
    'chemicals',
    'heavy-metals',
    'salt',
    'sediment',
  ]
  const covered = new Set<Contaminant>()
  for (const m of methods) for (const c of TREATMENTS[m].handles) covered.add(c)
  return all.filter((c) => !covered.has(c))
}

/**
 * Whether a treatment set covers the pathogens — the practical bar for most
 * sources. Chemical contamination is a separate question with a different
 * answer, which is why it is reported separately rather than folded in.
 */
export function coversPathogens(methods: TreatmentMethod[]): boolean {
  const pathogens: Contaminant[] = ['bacteria', 'viruses', 'protozoa', 'crypto']
  const uncovered = uncoveredContaminants(methods)
  return !pathogens.some((p) => uncovered.includes(p))
}

export type TreatmentGap = {
  severity: 'critical' | 'high' | 'elevated'
  title: string
  detail: string
}

/** Honest assessment of a household's treatment capability. */
export function treatmentGaps(methods: TreatmentMethod[]): TreatmentGap[] {
  const gaps: TreatmentGap[] = []

  if (methods.length === 0) {
    gaps.push({
      severity: 'critical',
      title: 'No way to make water safe',
      detail:
        'With no treatment method, only water you already have stored is drinkable. Boiling needs nothing but fuel and a pot, so this is the cheapest gap in preparedness to close.',
    })
    return gaps
  }

  const uncovered = uncoveredContaminants(methods)

  if (uncovered.includes('viruses')) {
    gaps.push({
      severity: 'high',
      title: 'Nothing you have removes viruses',
      detail:
        'Microbial filters do not stop viruses — they pass straight through the membrane. Add chlorine dioxide tablets, the ability to boil, or a filter specifically labelled a purifier. This is the single most common false sense of security in water preparedness.',
    })
  }

  if (uncovered.includes('crypto')) {
    gaps.push({
      severity: 'high',
      title: 'Cryptosporidium is not covered',
      detail:
        'Bleach and plain chlorine barely touch Cryptosporidium. A microbial filter removes it physically, and boiling kills it. Chemical treatment alone is not enough.',
    })
  }

  if (uncovered.includes('chemicals')) {
    gaps.push({
      severity: 'elevated',
      title: 'No method here removes chemical contamination',
      detail:
        'Boiling, filtering and chemical treatment all leave fuel, solvents and industrial contamination untouched — boiling concentrates them. If flooding may have reached fuel tanks or industrial sites, the answer is a different source, not more treatment.',
    })
  }

  if (methods.every((m) => TREATMENTS[m].needsEnergy)) {
    gaps.push({
      severity: 'elevated',
      title: 'All your treatment needs power or fuel',
      detail:
        'Every method you have depends on energy. Chemical tablets work with nothing at all and store for years — worth keeping as the fallback.',
    })
  }

  return gaps
}

/* ---------- Freezing ---------- */

/**
 * Water expands by about 9% when it freezes, which is enough to split rigid
 * containers. A reserve stored in an unheated garage or shed is at risk in
 * exactly the event it exists for.
 */
export const WATER_EXPANSION_ON_FREEZING = 1.09

export type StorageLocation = 'heated-interior' | 'unheated-interior' | 'garage' | 'outdoors'

export const STORAGE_LOCATION_LABEL: Record<StorageLocation, string> = {
  'heated-interior': 'Inside, heated',
  'unheated-interior': 'Inside, unheated (basement, crawlspace)',
  garage: 'Garage or shed',
  outdoors: 'Outdoors',
}

export type FreezeRisk = {
  atRisk: boolean
  severity: 'critical' | 'high' | 'elevated' | 'none'
  detail: string
}

/**
 * Whether stored water is likely to freeze.
 *
 * The outage case is what matters: an unheated interior space stays above
 * freezing only while the building is heated, so losing heat puts the water
 * reserve at risk at the same moment it becomes essential.
 */
export function freezeRisk(
  location: StorageLocation,
  outdoorTempC: number,
  hasOffGridHeat: boolean,
): FreezeRisk {
  if (outdoorTempC > 4) {
    return { atRisk: false, severity: 'none', detail: 'Not cold enough to freeze stored water.' }
  }

  if (location === 'outdoors' || location === 'garage') {
    return {
      atRisk: true,
      severity: 'critical',
      detail: `At ${outdoorTempC} °C, water stored in ${STORAGE_LOCATION_LABEL[location].toLowerCase()} will freeze. Water expands about 9% as it does, which splits rigid containers — you lose both the water and the container, during the event it was for. Move it inside, or accept it as non-drinking reserve only.`,
    }
  }

  if (location === 'unheated-interior') {
    return {
      atRisk: !hasOffGridHeat,
      severity: hasOffGridHeat ? 'elevated' : 'high',
      detail: hasOffGridHeat
        ? 'An unheated basement normally stays above freezing while the house is heated, and you can heat without the grid. Leave headspace in containers anyway.'
        : `An unheated space stays above freezing only while the building is heated, and you have no heat without the grid. At ${outdoorTempC} °C the reserve would freeze during a winter outage.`,
    }
  }

  return {
    atRisk: false,
    severity: 'none',
    detail: 'Stored in heated space, so freezing is not a concern while you can hold temperature.',
  }
}

/** Headspace to leave so a container survives freezing. */
export function headspaceLitres(containerLitres: number): number {
  return Math.round(containerLitres * (WATER_EXPANSION_ON_FREEZING - 1) * 100) / 100
}

/* ---------- Rotation ---------- */

/**
 * Municipal tap water in a sealed, food-grade, opaque container keeps about six
 * months before it should be refreshed. Commercially bottled water carries its
 * own date and lasts far longer. Light drives algae, which is why clear
 * containers in daylight go bad fastest.
 */
export const TAP_WATER_ROTATION_MONTHS = 6

export function rotationNote(isCommerciallyBottled: boolean): string {
  return isCommerciallyBottled
    ? 'Commercially bottled water keeps for years — go by the printed date. Store out of sunlight and away from fuel or solvents, because plastic is permeable to vapour.'
    : `Refresh tap water stored at home every ${TAP_WATER_ROTATION_MONTHS} months. Use food-grade, opaque containers kept out of sunlight; clear containers in daylight grow algae.`
}
