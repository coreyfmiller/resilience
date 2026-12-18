/**
 * The user-facing inventory record, and its bridge to the engine.
 *
 * A user thinks "fifteen 4-litre jugs". The engine needs 60 litres. That
 * translation is the `yield`, and getting it wrong silently corrupts every
 * survival number downstream â€” so yields come from a vetted preset catalogue
 * wherever possible, and anything entered freehand is marked as unverified.
 */

import type { Capability, Condition, FuelType, SupplyItem, Yield } from '@/lib/engine/supply'
import { cordOfWood, fuelLitres, pelletsKg, propaneCylinder20lb } from '@/lib/engine/supply'

export type InventoryCategory =
  | 'Water'
  | 'Food'
  | 'Fuel'
  | 'Power'
  | 'Heating'
  | 'Medical'
  | 'Sanitation'
  | 'Equipment'

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Water',
  'Food',
  'Fuel',
  'Power',
  'Heating',
  'Medical',
  'Sanitation',
  'Equipment',
]

/**
 * How a yield figure was arrived at. Surfaced in the UI because a household
 * betting on these numbers deserves to know which ones were guessed.
 */
export type YieldSource = 'preset' | 'user' | 'ai-suggested' | 'unknown'

export type InventoryRecord = {
  id: string
  name: string
  category: InventoryCategory
  quantity: number
  /** Display unit â€” "jugs", "cans", "kg". The engine uses `yield`. */
  unit: string
  /** Optional stocking goal. Null means no target set. */
  target: number | null
  location: string
  /** ISO date, or null for non-perishables. */
  expires: string | null
  /** ISO date the user last physically verified this item. */
  lastChecked: string | null
  notes: string
  /** What one unit contributes to the engine. Null when unclassified. */
  yield: Yield | null
  yieldSource: YieldSource
  /** Preset this came from, for re-deriving yields if a preset is corrected. */
  presetId?: string
}

/* ---------- Preset catalogue ---------- */

export type Preset = {
  id: string
  label: string
  category: InventoryCategory
  unit: string
  yield: Yield
  /** Where the yield figure comes from. */
  source: string
}

/**
 * Common household preparedness items with known yields.
 *
 * Calorie figures are per standard serving sizes from nutritional labelling;
 * fuel energy from the sourced constants. These exist so a user can stock an
 * inventory quickly and correctly without typing energy densities, and so the
 * engine is not fed guesses.
 */
export const PRESETS: Preset[] = [
  /* Water */
  { id: 'water-jug-4l', label: 'Bottled water â€” 4 L jug', category: 'Water', unit: 'jugs', yield: { type: 'water', litresPerUnit: 4 }, source: 'Container volume' },
  { id: 'water-bottle-500', label: 'Bottled water â€” 500 mL', category: 'Water', unit: 'bottles', yield: { type: 'water', litresPerUnit: 0.5 }, source: 'Container volume' },
  { id: 'water-case-24', label: 'Case of water â€” 24 Ã— 500 mL', category: 'Water', unit: 'cases', yield: { type: 'water', litresPerUnit: 12 }, source: 'Container volume' },
  { id: 'water-jerry-20l', label: 'Water container â€” 20 L', category: 'Water', unit: 'containers', yield: { type: 'water', litresPerUnit: 20 }, source: 'Container volume' },
  { id: 'water-barrel-200l', label: 'Water barrel â€” 200 L', category: 'Water', unit: 'barrels', yield: { type: 'water', litresPerUnit: 200 }, source: 'Container volume' },
  { id: 'water-tablet', label: 'Purification tablet (treats 1 L)', category: 'Water', unit: 'tablets', yield: { type: 'water-treatment', litresPerUnit: 1 }, source: 'Manufacturer dosing' },

  /* Food â€” kcal per unit */
  { id: 'food-rice-kg', label: 'Rice, dry â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'food', kcalPerUnit: 3600 }, source: '~360 kcal/100 g dry' },
  { id: 'food-pasta-kg', label: 'Pasta, dry â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'food', kcalPerUnit: 3600 }, source: '~360 kcal/100 g dry' },
  { id: 'food-beans-kg', label: 'Dried beans/lentils â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'food', kcalPerUnit: 3400 }, source: '~340 kcal/100 g dry' },
  { id: 'food-oats-kg', label: 'Rolled oats â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'food', kcalPerUnit: 3800 }, source: '~380 kcal/100 g dry' },
  { id: 'food-flour-kg', label: 'Flour â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'food', kcalPerUnit: 3640 }, source: '~364 kcal/100 g' },
  { id: 'food-can-veg', label: 'Canned vegetables â€” ~400 g tin', category: 'Food', unit: 'cans', yield: { type: 'food', kcalPerUnit: 250 }, source: 'Typical label value' },
  { id: 'food-can-meat', label: 'Canned meat/fish â€” ~170 g tin', category: 'Food', unit: 'cans', yield: { type: 'food', kcalPerUnit: 300 }, source: 'Typical label value' },
  { id: 'food-freeze-dried', label: 'Freeze-dried meal pouch', category: 'Food', unit: 'pouches', yield: { type: 'food', kcalPerUnit: 400 }, source: 'Typical label value' },
  { id: 'food-peanut-butter', label: 'Peanut butter â€” 500 g jar', category: 'Food', unit: 'jars', yield: { type: 'food', kcalPerUnit: 2950 }, source: '~590 kcal/100 g' },
  { id: 'food-cooking-oil-l', label: 'Cooking oil â€” per litre', category: 'Food', unit: 'L', yield: { type: 'food', kcalPerUnit: 8800 }, source: '~884 kcal/100 g' },
  { id: 'food-pet-kibble-kg', label: 'Pet kibble â€” per kg', category: 'Food', unit: 'kg', yield: { type: 'pet-food', kcalPerUnit: 3500 }, source: 'Typical dry dog food' },

  /* Fuel */
  { id: 'fuel-gasoline-l', label: 'Gasoline â€” per litre', category: 'Fuel', unit: 'L', yield: fuelLitres('gasoline', 1), source: '~32 MJ/L' },
  { id: 'fuel-diesel-l', label: 'Diesel â€” per litre', category: 'Fuel', unit: 'L', yield: fuelLitres('diesel', 1), source: '~36 MJ/L' },
  { id: 'fuel-kerosene-l', label: 'Kerosene â€” per litre', category: 'Fuel', unit: 'L', yield: fuelLitres('kerosene', 1), source: '~35 MJ/L' },
  { id: 'fuel-propane-20lb', label: 'Propane cylinder â€” 20 lb', category: 'Fuel', unit: 'tanks', yield: propaneCylinder20lb(), source: '9.07 kg at 46.3 MJ/kg' },
  { id: 'fuel-propane-100lb', label: 'Propane cylinder â€” 100 lb', category: 'Fuel', unit: 'tanks', yield: { type: 'fuel', fuel: 'propane', mjPerUnit: 45.4 * 46.3 }, source: '45.4 kg at 46.3 MJ/kg â€” vaporises far better in cold than a 20 lb' },
  { id: 'fuel-heating-oil-l', label: 'Heating oil â€” per litre', category: 'Heating', unit: 'L', yield: fuelLitres('heating-oil', 1), source: '~36 MJ/L (#2 fuel oil)' },
  { id: 'fuel-wood-cord', label: 'Firewood â€” seasoned hardwood cord', category: 'Heating', unit: 'cords', yield: cordOfWood(), source: '~21,000 MJ/cord' },
  { id: 'fuel-pellets-kg', label: 'Wood pellets â€” per kg', category: 'Heating', unit: 'kg', yield: pelletsKg(1), source: '~17.5 MJ/kg, kiln-dried below 10% moisture' },
  { id: 'fuel-pellets-bag', label: 'Wood pellets â€” 18 kg bag', category: 'Heating', unit: 'bags', yield: pelletsKg(18), source: '18 kg at ~17.5 MJ/kg' },

  /* Power */
  { id: 'power-station-1kwh', label: 'Power station â€” 1 kWh', category: 'Power', unit: 'units', yield: { type: 'stored-electricity', wattHoursPerUnit: 1000 }, source: 'Nameplate capacity' },
  { id: 'power-station-500wh', label: 'Power station â€” 500 Wh', category: 'Power', unit: 'units', yield: { type: 'stored-electricity', wattHoursPerUnit: 500 }, source: 'Nameplate capacity' },
  { id: 'power-bank-100wh', label: 'Power bank â€” ~100 Wh', category: 'Power', unit: 'units', yield: { type: 'stored-electricity', wattHoursPerUnit: 100 }, source: 'Nameplate capacity' },

  /* Sanitation */
  { id: 'san-waste-bag', label: 'Waste bag with absorbent (1 use)', category: 'Sanitation', unit: 'bags', yield: { type: 'sanitation', usesPerUnit: 1 }, source: 'One person-use' },
  { id: 'san-bucket-kit', label: 'Bucket toilet kit', category: 'Sanitation', unit: 'kits', yield: { type: 'capability', capability: 'manage-waste', condition: 'working' }, source: 'Enables waste management' },

  /* Equipment â€” capabilities */
  { id: 'cap-generator', label: 'Generator', category: 'Power', unit: 'units', yield: { type: 'capability', capability: 'generate-electricity', condition: 'untested' }, source: 'Enables electricity from fuel' },
  { id: 'cap-camp-stove', label: 'Camp stove', category: 'Equipment', unit: 'units', yield: { type: 'capability', capability: 'cook-off-grid', condition: 'working' }, source: 'Enables off-grid cooking' },
  { id: 'cap-water-filter', label: 'Water filter', category: 'Water', unit: 'units', yield: { type: 'capability', capability: 'treat-water', condition: 'working' }, source: 'Enables water treatment' },
  { id: 'cap-rain-barrel', label: 'Rain collection system', category: 'Water', unit: 'units', yield: { type: 'capability', capability: 'collect-water', condition: 'working' }, source: 'Enables water collection' },
  { id: 'cap-weather-radio', label: 'Hand-crank / weather radio', category: 'Equipment', unit: 'units', yield: { type: 'capability', capability: 'receive-broadcast', condition: 'working' }, source: 'Enables emergency broadcast' },
  { id: 'cap-co-detector', label: 'Carbon monoxide detector (battery or battery-backup)', category: 'Equipment', unit: 'units', yield: { type: 'capability', capability: 'detect-co', condition: 'working' }, source: 'Life-safety for any indoor combustion heating' },
]

export const PRESETS_BY_ID: Record<string, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p]))

export function presetsForCategory(category: InventoryCategory): Preset[] {
  return PRESETS.filter((p) => p.category === category)
}

/* ---------- Construction ---------- */

let sequence = 0

/** Collision-resistant id that works without crypto.randomUUID on old browsers. */
export function newId(prefix = 'inv'): string {
  sequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${Date.now().toString(36)}-${sequence.toString(36)}-${random}`
}

export function blankRecord(overrides: Partial<InventoryRecord> = {}): InventoryRecord {
  return {
    id: newId(),
    name: '',
    category: 'Equipment',
    quantity: 0,
    unit: 'units',
    target: null,
    location: '',
    expires: null,
    lastChecked: null,
    notes: '',
    yield: null,
    yieldSource: 'unknown',
    ...overrides,
  }
}

/** Build a record from a preset, so the yield is correct by construction. */
export function recordFromPreset(
  presetId: string,
  quantity: number,
  overrides: Partial<InventoryRecord> = {},
): InventoryRecord {
  const preset = PRESETS_BY_ID[presetId]
  if (!preset) return blankRecord({ quantity, ...overrides })
  return blankRecord({
    name: preset.label,
    category: preset.category,
    unit: preset.unit,
    quantity,
    yield: preset.yield,
    yieldSource: 'preset',
    presetId,
    ...overrides,
  })
}

/* ---------- Bridge to the engine ---------- */

/** Records with no classified yield cannot contribute to endurance. */
export function toSupplyItems(records: InventoryRecord[]): SupplyItem[] {
  return records
    .filter((r): r is InventoryRecord & { yield: Yield } => r.yield !== null)
    .map((r) => ({
      id: r.id,
      name: r.name,
      quantity: r.quantity,
      unit: r.unit,
      yield: r.yield,
      expires: r.expires,
      location: r.location,
    }))
}

/** Items the user has entered but which the engine cannot use yet. */
export function unclassified(records: InventoryRecord[]): InventoryRecord[] {
  return records.filter((r) => r.yield === null)
}

/* ---------- Display helpers ---------- */

export function describeYield(y: Yield | null): string {
  if (!y) return 'Not counted â€” no yield set'
  switch (y.type) {
    case 'water':
      return `${y.litresPerUnit} L each`
    case 'water-treatment':
      return `treats ${y.litresPerUnit} L each`
    case 'food':
      return `${y.kcalPerUnit.toLocaleString()} kcal each`
    case 'pet-food':
      return `${y.kcalPerUnit.toLocaleString()} kcal each (pet)`
    case 'fuel':
      return `${Math.round(y.mjPerUnit).toLocaleString()} MJ each (${y.fuel})`
    case 'stored-electricity':
      return `${y.wattHoursPerUnit.toLocaleString()} Wh each`
    case 'sanitation':
      return `${y.usesPerUnit} use${y.usesPerUnit === 1 ? '' : 's'} each`
    case 'medication':
      return `${y.daysPerUnit} day${y.daysPerUnit === 1 ? '' : 's'} of supply each`
    case 'capability':
      return `Equipment â€” ${y.capability.replace(/-/g, ' ')} (${y.condition})`
  }
}

export type { Capability, Condition, FuelType, Yield }
