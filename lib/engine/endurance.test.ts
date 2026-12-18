import { describe, expect, it } from 'vitest'
import type { Member } from '@/lib/members'
import { householdDailyNeeds } from './needs'
import {
  aggregateSupply,
  cordOfWood,
  electricityFromFuel,
  fuelLitres,
  hasCapability,
  heatFromFuel,
  propaneCylinder20lb,
  type SupplyItem,
} from './supply'
import { computeEndurance, strategyGapFor, type DwellingProfile } from './endurance'
import { waterStorageAdvice } from './targets'

/* ---------- Fixtures ---------- */

function member(overrides: Partial<Member> = {}): Member {
  return {
    id: 'm1',
    name: 'Test Person',
    role: 'adult',
    age: 40,
    mobility: 'independent',
    dietary: [],
    conditions: [],
    medications: [],
    powerDependent: '',
    notes: '',
    ...overrides,
  }
}

/** The app's demo household: 2 adults, a 9-year-old, a senior, a 32 kg dog. */
const HOUSEHOLD: Member[] = [
  member({ id: 'dana', name: 'Dana', role: 'adult' }),
  member({ id: 'ian', name: 'Ian', role: 'adult' }),
  member({ id: 'ava', name: 'Ava', role: 'child', age: 9 }),
  member({
    id: 'ruth',
    name: 'Ruth',
    role: 'senior',
    age: 74,
    medications: [
      { id: 'd1', name: 'Insulin glargine', supplyDays: 12, refrigerated: true },
      { id: 'd2', name: 'Metformin', supplyDays: 20, refrigerated: false },
    ],
  }),
  member({ id: 'bear', name: 'Bear', role: 'pet', weightKg: 32 }),
]

/**
 * Heating appliances live on the household profile, not in inventory — a wood
 * stove is part of the building, not a supply. So fixtures declare them here.
 */
const DWELLING: DwellingProfile = {
  insulation: 'average',
  outdoorTempC: -10,
  essentialLoadKwh: 3,
  heatSources: [{ id: 'h1', type: 'wood-stove', isPrimary: true }],
  backupPowerKw: 0,
}

/** A home whose only heat needs grid power. */
const ALL_ELECTRIC: DwellingProfile = {
  ...DWELLING,
  heatSources: [{ id: 'h1', type: 'heat-pump', isPrimary: true }],
}

/** A home with no heat source recorded at all. */
const NO_HEAT: DwellingProfile = { ...DWELLING, heatSources: [] }

function item(id: string, quantity: number, y: SupplyItem['yield'], unit = 'units'): SupplyItem {
  return { id, name: id, quantity, unit, yield: y }
}

/* ---------- Supply aggregation ---------- */

describe('aggregateSupply', () => {
  it('converts counted containers into litres', () => {
    const a = aggregateSupply([item('jugs', 15, { type: 'water', litresPerUnit: 4 }, 'jugs')])
    expect(a.waterL).toBe(60)
  })

  it('takes the shortest medication supply per member, not the total', () => {
    // A year of metformin does not cover a 12-day insulin gap.
    const a = aggregateSupply([
      item('insulin', 12, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
      item('metformin', 365, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
    ])
    expect(a.medicationDays.ruth).toBe(12)
  })

  it('discounts battery capacity for depth of discharge and inverter loss', () => {
    const a = aggregateSupply([item('battery', 1, { type: 'stored-electricity', wattHoursPerUnit: 1000 })])
    expect(a.storedWh).toBe(800)
  })

  it('treats a zero quantity of equipment as not owned', () => {
    const a = aggregateSupply([
      item('radio', 0, { type: 'capability', capability: 'receive-broadcast', condition: 'working' }),
    ])
    expect(hasCapability(a, 'receive-broadcast')).toBe(false)
  })

  it('keeps the best condition when duplicates exist', () => {
    const a = aggregateSupply([
      item('stove-a', 1, { type: 'capability', capability: 'heat-with-wood', condition: 'broken' }),
      item('stove-b', 1, { type: 'capability', capability: 'heat-with-wood', condition: 'working' }),
    ])
    expect(a.capabilities['heat-with-wood']).toBe('working')
  })

  it('counts an untested generator as usable but distinguishable', () => {
    const a = aggregateSupply([
      item('gen', 1, { type: 'capability', capability: 'generate-electricity', condition: 'untested' }),
    ])
    expect(hasCapability(a, 'generate-electricity')).toBe(true)
    expect(a.capabilities['generate-electricity']).toBe('untested')
  })
})

/* ---------- The capability gate ---------- */

describe('fuel is worthless without the equipment to use it', () => {
  it('yields no electricity from gasoline without a generator', () => {
    const a = aggregateSupply([item('gas', 1, fuelLitres('gasoline', 20), 'L')])
    expect(a.fuelMJ.gasoline).toBeGreaterThan(0)
    expect(electricityFromFuel(a)).toBe(0)
  })

  it('yields electricity once a generator is present', () => {
    const a = aggregateSupply([
      item('gas', 1, fuelLitres('gasoline', 20), 'L'),
      item('gen', 1, { type: 'capability', capability: 'generate-electricity', condition: 'working' }),
    ])
    expect(electricityFromFuel(a)).toBeGreaterThan(0)
  })

  it('yields no heat from wood without a stove', () => {
    const a = aggregateSupply([item('wood', 2, cordOfWood(), 'cords')])
    expect(heatFromFuel(a)).toBe(0)
  })

  it('yields heat once a stove is present, derated for efficiency', () => {
    const a = aggregateSupply([
      item('wood', 1, cordOfWood(), 'cords'),
      item('stove', 1, { type: 'capability', capability: 'heat-with-wood', condition: 'working' }),
    ])
    // 21,000 MJ/cord at 70% stove efficiency.
    expect(heatFromFuel(a)).toBeCloseTo(14_700, 0)
  })

  it('does not credit propane heat to a wood stove', () => {
    const a = aggregateSupply([
      item('propane', 3, propaneCylinder20lb(), 'tanks'),
      item('stove', 1, { type: 'capability', capability: 'heat-with-wood', condition: 'working' }),
    ])
    expect(heatFromFuel(a)).toBe(0)
  })

  it('counts zone heating as a large reduction in demand', () => {
    const needs = householdDailyNeeds(HOUSEHOLD)
    const supply = aggregateSupply([item('wood', 1, cordOfWood(), 'cords')])
    const whole = computeEndurance(HOUSEHOLD, needs, supply, DWELLING, 30)
      .resources.find((r) => r.resource === 'heat')!.days
    const oneRoom = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, heatingZone: 'single-room' },
      30,
    ).resources.find((r) => r.resource === 'heat')!.days
    // Retreating to one room should roughly triple how long the wood lasts.
    expect(oneRoom).toBeGreaterThan(whole * 2.5)
  })

  it('halves usable heat for green firewood', () => {
    const needs = householdDailyNeeds(HOUSEHOLD)
    const supply = aggregateSupply([item('wood', 2, cordOfWood(), 'cords')])
    const seasoned = computeEndurance(HOUSEHOLD, needs, supply, DWELLING, 30)
      .resources.find((r) => r.resource === 'heat')!.days
    const green = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, woodCondition: 'green' },
      30,
    ).resources.find((r) => r.resource === 'heat')!.days
    expect(green).toBeCloseTo(seasoned / 2, 0)
  })

  it('treats a gas furnace with a powered blower as not fuel-limited', () => {
    const needs = householdDailyNeeds(HOUSEHOLD)
    const heat = computeEndurance(
      HOUSEHOLD,
      needs,
      aggregateSupply([]),
      {
        ...DWELLING,
        heatSources: [{ id: 'g', type: 'gas-furnace', isPrimary: true }],
        backupPowerKw: 2,
      },
      90,
    ).resources.find((r) => r.resource === 'heat')!
    expect(heat.days).toBe(Infinity)
    expect(heat.basis).toContain('not fuel-limited')
  })
})

/* ---------- Water treatment needs a source ---------- */

describe('water treatment capacity is not a reserve on its own', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)
  const supply: SupplyItem[] = [
    item('jugs', 15, { type: 'water', litresPerUnit: 4 }, 'jugs'),
    item('tablets', 50, { type: 'water-treatment', litresPerUnit: 1 }, 'tabs'),
    item('filter', 1, { type: 'capability', capability: 'treat-water', condition: 'working' }),
  ]

  it('ignores treatment capacity when no source is recorded', () => {
    const r = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), DWELLING, 30)
    const water = r.resources.find((x) => x.resource === 'water')!
    expect(water.days).toBeCloseTo(3.6, 1)
    expect(water.basis).toContain('no water source recorded')
  })

  it('counts it once a source exists', () => {
    const r = computeEndurance(
      HOUSEHOLD,
      needs,
      aggregateSupply(supply),
      { ...DWELLING, hasWaterSource: true },
      30,
    )
    const water = r.resources.find((x) => x.resource === 'water')!
    expect(water.days).toBeCloseTo(6.6, 1)
  })
})

/* ---------- The building's own water ---------- */

describe("the building's water is an unlock, not a gift", () => {
  const needs = householdDailyNeeds(HOUSEHOLD)
  const supply = aggregateSupply([item('jugs', 15, { type: 'water', litresPerUnit: 4 }, 'jugs')])

  it('does not count toward endurance by default', () => {
    // Counting it automatically would hand every household ~190 L of endurance
    // they do not know they have and could not retrieve under pressure.
    const water = computeEndurance(HOUSEHOLD, needs, supply, DWELLING, 30)
      .resources.find((r) => r.resource === 'water')!
    expect(water.days).toBeCloseTo(3.6, 1)
  })

  it('is reported as a costed-at-nothing opportunity instead', () => {
    const water = computeEndurance(HOUSEHOLD, needs, supply, DWELLING, 30)
      .resources.find((r) => r.resource === 'water')!
    expect(water.opportunity).toBeDefined()
    expect(water.opportunity!.litres).toBeGreaterThan(150)
    expect(water.opportunity!.extraDays).toBeGreaterThan(10)
    expect(water.opportunity!.detail).toContain('no cost')
  })

  it('counts once the household confirms it can access it', () => {
    const water = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, canAccessBuildingWater: true },
      30,
    ).resources.find((r) => r.resource === 'water')!
    expect(water.days).toBeGreaterThan(14)
    expect(water.opportunity).toBeUndefined()
    expect(water.basis).toContain('in the building')
  })

  it('offers nothing extra for a tankless home', () => {
    const water = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, waterHeaterLitres: 0 },
      30,
    ).resources.find((r) => r.resource === 'water')!
    // Pipes only — a fraction of a day, not worth presenting as a win.
    expect(water.opportunity!.litres).toBeLessThan(30)
  })

  it('flags having a source with no way to treat it', () => {
    const water = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, hasWaterSource: true, treatmentMethods: [] },
      30,
    ).resources.find((r) => r.resource === 'water')!
    expect(water.blocker).toContain('no way to make it safe')
  })

  it('clears that blocker once a treatment method is recorded', () => {
    const water = computeEndurance(
      HOUSEHOLD,
      needs,
      supply,
      { ...DWELLING, hasWaterSource: true, treatmentMethods: ['boiling'] },
      30,
    ).resources.find((r) => r.resource === 'water')!
    expect(water.blocker).toBeUndefined()
  })
})

/* ---------- Power from a real load list ---------- */

describe('power from appliance loads rather than a flat figure', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)
  const battery = aggregateSupply([
    item('battery', 2, { type: 'stored-electricity', wattHoursPerUnit: 1000 }),
  ])

  it('uses the load list when present', () => {
    const power = computeEndurance(
      HOUSEHOLD,
      needs,
      battery,
      { ...DWELLING, loadEntries: [{ applianceId: 'fridge-freezer', count: 1 }] },
      30,
    ).resources.find((r) => r.resource === 'power')!
    // 1.6 kWh usable over ~1.19 kWh/day, not the flat 3 kWh default.
    expect(power.days).toBeGreaterThan(1.2)
    expect(power.basis).toContain('appliance')
  })

  it('names life-critical equipment when there is no power at all', () => {
    const power = computeEndurance(
      HOUSEHOLD,
      needs,
      aggregateSupply([]),
      { ...DWELLING, loadEntries: [{ applianceId: 'oxygen-concentrator', count: 1 }] },
      30,
    ).resources.find((r) => r.resource === 'power')!
    expect(power.blocker).toContain('oxygen concentrator')
  })

  it('reports how long life-critical loads alone would last', () => {
    const power = computeEndurance(
      HOUSEHOLD,
      needs,
      battery,
      {
        ...DWELLING,
        loadEntries: [
          { applianceId: 'cpap', count: 1 },
          { applianceId: 'fridge-freezer', count: 1 },
        ],
      },
      30,
    ).resources.find((r) => r.resource === 'power')!
    expect(power.basis).toContain('life-critical loads alone')
  })

  it('falls back to the flat figure when no loads are listed', () => {
    const power = computeEndurance(HOUSEHOLD, needs, battery, DWELLING, 30)
      .resources.find((r) => r.resource === 'power')!
    expect(power.basis).toContain('Wh/day')
  })
})

/* ---------- The headline regression ---------- */

describe('the demo household, computed rather than typed in', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)

  // Mirrors lib/data.ts: reasonable food and heat, a tested generator with
  // fuel, prescriptions short, and — as in the original data — no waste
  // management of any kind.
  const supply: SupplyItem[] = [
    item('jugs', 15, { type: 'water', litresPerUnit: 4 }, 'jugs'),
    item('rice', 18, { type: 'food', kcalPerUnit: 3600 }, 'kg'),
    item('cans', 64, { type: 'food', kcalPerUnit: 250 }, 'cans'),
    item('stove-fuel', 3, propaneCylinder20lb(), 'tanks'),
    item('camp-stove', 1, { type: 'capability', capability: 'cook-off-grid', condition: 'working' }),
    item('wood', 2, cordOfWood(), 'cords'),
    item('gas', 1, fuelLitres('gasoline', 20), 'L'),
    item('generator', 1, { type: 'capability', capability: 'generate-electricity', condition: 'untested' }),
    item('insulin', 12, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
    item('metformin', 20, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
  ]
  const result = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), DWELLING, 30)

  it('finds 3.6 days of water where the old fixture claimed 5', () => {
    const water = result.resources.find((x) => x.resource === 'water')!
    // 60 L stored ÷ 16.76 L/day = 3.58. lib/data.ts asserted 5 days.
    expect(water.days).toBeCloseTo(3.6, 1)
    expect(water.days).toBeLessThan(5)
  })

  it('identifies sanitation as the binding constraint, at zero days', () => {
    // The household is well stocked on food and heat but has no waste system
    // at all — the gap the original data listed as "missing entirely".
    expect(result.limitedBy).toBe('sanitation')
    expect(result.days).toBe(0)
  })

  it('ranks water as more urgent than food when both run out together', () => {
    const bare = computeEndurance(HOUSEHOLD, needs, aggregateSupply([]), DWELLING, 30)
    // Everything is zero; dehydration outranks starvation.
    expect(bare.limitedBy).toBe('water')
  })

  it('explains why sanitation fails rather than just scoring it zero', () => {
    const san = result.resources.find((x) => x.resource === 'sanitation')!
    expect(san.blocker).toContain('sanitation fails within a day')
  })

  it('reports every resource below the target as a shortfall', () => {
    expect(result.shortfalls.map((s) => s.resource)).toContain('water')
    expect(result.shortfalls.map((s) => s.resource)).toContain('medical')
  })

  it("sets medical endurance by Ruth's insulin, not her metformin", () => {
    const withMeds = aggregateSupply([
      ...supply,
      item('insulin', 12, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
      item('metformin', 20, { type: 'medication', memberId: 'ruth', daysPerUnit: 1 }),
    ])
    const r = computeEndurance(HOUSEHOLD, needs, withMeds, DWELLING, 30)
    const medical = r.resources.find((x) => x.resource === 'medical')!
    expect(medical.days).toBe(12)
    expect(medical.basis).toContain('Ruth')
  })

  it('orders resources worst-first', () => {
    const days = result.resources.map((r) => r.days)
    expect([...days].sort((a, b) => a - b)).toEqual(days)
  })
})

/* ---------- Infinity is meaningful ---------- */

describe('unconstrained resources', () => {
  it('reports medical as unlimited when nobody takes medication', () => {
    const healthy = [member({ id: 'a', name: 'A' })]
    const needs = householdDailyNeeds(healthy)
    const r = computeEndurance(healthy, needs, aggregateSupply([]), DWELLING, 30)
    const medical = r.resources.find((x) => x.resource === 'medical')!
    expect(medical.days).toBe(Infinity)
  })

  it('reports heating as unlimited when no heating is required', () => {
    const people = [member({ id: 'a', name: 'A' })]
    const needs = householdDailyNeeds(people)
    const r = computeEndurance(people, needs, aggregateSupply([]), { ...DWELLING, outdoorTempC: 20 }, 30)
    const heat = r.resources.find((x) => x.resource === 'heat')!
    expect(heat.days).toBe(Infinity)
  })

  it('never lets an unlimited resource become the limiting one', () => {
    const people = [member({ id: 'a', name: 'A' })]
    const needs = householdDailyNeeds(people)
    const r = computeEndurance(people, needs, aggregateSupply([]), DWELLING, 30)
    expect(r.limitedBy).not.toBe('medical')
  })
})

/* ---------- Non-linear tiers ---------- */

describe('storage stops being the answer', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)

  it('caps storable water days by mass, scaled to household size', () => {
    // 600 L practical limit ÷ 16.76 L/day ≈ 35.8 days for this family.
    const advice = waterStorageAdvice(needs.totalWaterL)
    expect(advice.feasibleDays).toBeCloseTo(35.8, 1)
  })

  it('gives a single person far more days from the same storage limit', () => {
    const solo = householdDailyNeeds([member({ id: 'a', name: 'A' })])
    expect(waterStorageAdvice(solo.totalWaterL).feasibleDays).toBeGreaterThan(
      waterStorageAdvice(needs.totalWaterL).feasibleDays,
    )
  })

  it('says a 30-day target is reachable by storage', () => {
    const water = computeEndurance(HOUSEHOLD, needs, aggregateSupply([]), DWELLING, 30)
      .resources.find((r) => r.resource === 'water')!
    expect(strategyGapFor(water, 30).reachableByStorage).toBe(true)
  })

  it('says a 90-day target is not, and explains what to do instead', () => {
    const water = computeEndurance(HOUSEHOLD, needs, aggregateSupply([]), DWELLING, 90)
      .resources.find((r) => r.resource === 'water')!
    const gap = strategyGapFor(water, 90)
    expect(gap.reachableByStorage).toBe(false)
    expect(gap.advice?.beyond).toContain('renewable source')
  })
})

/* ---------- Stranded supplies ---------- */

describe('stranded supplies are called out, not silently ignored', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)

  it('flags generator fuel held without a generator', () => {
    const a = aggregateSupply([item('gas', 1, fuelLitres('gasoline', 20), 'L')])
    const power = computeEndurance(HOUSEHOLD, needs, a, DWELLING, 30)
      .resources.find((r) => r.resource === 'power')!
    expect(power.days).toBe(0)
    expect(power.blocker).toContain('no working generator')
  })

  it('flags heating fuel held with nothing to burn it in', () => {
    const a = aggregateSupply([item('wood', 2, cordOfWood(), 'cords')])
    const heat = computeEndurance(HOUSEHOLD, needs, a, ALL_ELECTRIC, 30)
      .resources.find((r) => r.resource === 'heat')!
    expect(heat.days).toBe(0)
    // The message names the source and why it cannot run, not just "unavailable".
    expect(heat.blocker).toContain('produces heat without the grid')
    expect(heat.blocker).toContain('Heat pump')
  })

  it('flags a home with no heat source recorded at all', () => {
    const a = aggregateSupply([item('wood', 2, cordOfWood(), 'cords')])
    const heat = computeEndurance(HOUSEHOLD, needs, a, NO_HEAT, 30)
      .resources.find((r) => r.resource === 'heat')!
    expect(heat.blocker).toContain('No heat sources recorded')
  })

  it('flags food that cannot be cooked', () => {
    const a = aggregateSupply([item('rice', 18, { type: 'food', kcalPerUnit: 3600 }, 'kg')])
    const food = computeEndurance(HOUSEHOLD, needs, a, DWELLING, 30)
      .resources.find((r) => r.resource === 'food')!
    expect(food.days).toBeGreaterThan(0)
    expect(food.blocker).toContain('off-grid cooking')
  })
})

/* ---------- Heating physics ---------- */

describe('heating demand', () => {
  const needs = householdDailyNeeds(HOUSEHOLD)
  const supply = [item('wood', 2, cordOfWood(), 'cords')]

  it('produces a plausible days-per-cord figure', () => {
    const r = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), DWELLING, 30)
    const heat = r.resources.find((x) => x.resource === 'heat')!
    // 2 cords at 70% = 29,400 MJ. Average house, 25 K delta = 388 MJ/day.
    // ~75 days for two cords, i.e. ~38 days per cord — consistent with
    // households burning 3-6 cords over a heating season.
    expect(heat.days).toBeGreaterThan(50)
    expect(heat.days).toBeLessThan(100)
  })

  it('burns through fuel faster in a leaky house', () => {
    const tight = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), { ...DWELLING, insulation: 'tight' }, 30)
    const leaky = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), { ...DWELLING, insulation: 'leaky' }, 30)
    const tightDays = tight.resources.find((x) => x.resource === 'heat')!.days
    const leakyDays = leaky.resources.find((x) => x.resource === 'heat')!.days
    expect(leakyDays).toBeLessThan(tightDays)
  })

  it('burns through fuel faster in colder weather', () => {
    const mild = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), { ...DWELLING, outdoorTempC: 5 }, 30)
    const cold = computeEndurance(HOUSEHOLD, needs, aggregateSupply(supply), { ...DWELLING, outdoorTempC: -25 }, 30)
    expect(cold.resources.find((x) => x.resource === 'heat')!.days)
      .toBeLessThan(mild.resources.find((x) => x.resource === 'heat')!.days)
  })
})
