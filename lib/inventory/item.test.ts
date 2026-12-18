import { describe, expect, it } from 'vitest'
import { aggregateSupply, hasCapability } from '@/lib/engine/supply'
import {
  PRESETS,
  PRESETS_BY_ID,
  blankRecord,
  describeYield,
  newId,
  presetsForCategory,
  recordFromPreset,
  toSupplyItems,
  unclassified,
} from './item'

describe('preset catalogue', () => {
  it('has unique ids', () => {
    const ids = PRESETS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every preset a yield and a stated source', () => {
    for (const p of PRESETS) {
      expect(p.yield, p.id).toBeDefined()
      expect(p.source.length, p.id).toBeGreaterThan(0)
    }
  })

  it('never ships a zero or negative yield', () => {
    // A zero yield silently contributes nothing while looking stocked.
    for (const p of PRESETS) {
      const y = p.yield
      if (y.type === 'water' || y.type === 'water-treatment') expect(y.litresPerUnit, p.id).toBeGreaterThan(0)
      if (y.type === 'food' || y.type === 'pet-food') expect(y.kcalPerUnit, p.id).toBeGreaterThan(0)
      if (y.type === 'fuel') expect(y.mjPerUnit, p.id).toBeGreaterThan(0)
      if (y.type === 'stored-electricity') expect(y.wattHoursPerUnit, p.id).toBeGreaterThan(0)
      if (y.type === 'sanitation') expect(y.usesPerUnit, p.id).toBeGreaterThan(0)
    }
  })

  it('filters by category', () => {
    const water = presetsForCategory('Water')
    expect(water.length).toBeGreaterThan(0)
    expect(water.every((p) => p.category === 'Water')).toBe(true)
  })
})

describe('recordFromPreset', () => {
  it('carries the vetted yield rather than a guess', () => {
    const r = recordFromPreset('water-jug-4l', 15)
    expect(r.yield).toEqual({ type: 'water', litresPerUnit: 4 })
    expect(r.yieldSource).toBe('preset')
    expect(r.presetId).toBe('water-jug-4l')
  })

  it('turns 15 jugs into 60 litres through the engine', () => {
    const supply = toSupplyItems([recordFromPreset('water-jug-4l', 15)])
    expect(aggregateSupply(supply).waterL).toBe(60)
  })

  it('maps a case of 24 bottles to 12 litres', () => {
    const supply = toSupplyItems([recordFromPreset('water-case-24', 2)])
    expect(aggregateSupply(supply).waterL).toBe(24)
  })

  it('records a generator as an untested capability, not a quantity', () => {
    const a = aggregateSupply(toSupplyItems([recordFromPreset('cap-generator', 1)]))
    expect(hasCapability(a, 'generate-electricity')).toBe(true)
    expect(a.capabilities['generate-electricity']).toBe('untested')
    expect(a.waterL).toBe(0)
    expect(a.foodKcal).toBe(0)
  })

  it('falls back to a blank record for an unknown preset id', () => {
    const r = recordFromPreset('does-not-exist', 5)
    expect(r.quantity).toBe(5)
    expect(r.yield).toBeNull()
    expect(r.yieldSource).toBe('unknown')
  })

  it('accepts overrides without losing the yield', () => {
    const r = recordFromPreset('food-rice-kg', 18, { location: 'Pantry' })
    expect(r.location).toBe('Pantry')
    expect(r.yield).toEqual({ type: 'food', kcalPerUnit: 3600 })
  })
})

describe('engine bridge', () => {
  it('excludes unclassified items from the supply calculation', () => {
    const records = [
      recordFromPreset('water-jug-4l', 10),
      blankRecord({ name: 'Mystery box', quantity: 99 }),
    ]
    expect(toSupplyItems(records)).toHaveLength(1)
    expect(aggregateSupply(toSupplyItems(records)).waterL).toBe(40)
  })

  it('reports unclassified items so they can be surfaced, not hidden', () => {
    const records = [
      recordFromPreset('water-jug-4l', 10),
      blankRecord({ name: 'Mystery box', quantity: 99 }),
    ]
    expect(unclassified(records).map((r) => r.name)).toEqual(['Mystery box'])
  })

  it('sums several food presets into one calorie total', () => {
    const a = aggregateSupply(
      toSupplyItems([
        recordFromPreset('food-rice-kg', 18),
        recordFromPreset('food-can-veg', 64),
      ]),
    )
    expect(a.foodKcal).toBe(18 * 3600 + 64 * 250)
  })

  it('keeps pet food out of the human calorie total', () => {
    const a = aggregateSupply(toSupplyItems([recordFromPreset('food-pet-kibble-kg', 10)]))
    expect(a.foodKcal).toBe(0)
    expect(a.petFoodKcal).toBe(35_000)
  })
})

describe('newId', () => {
  it('does not collide across rapid calls', () => {
    const ids = Array.from({ length: 500 }, () => newId())
    expect(new Set(ids).size).toBe(500)
  })
})

describe('describeYield', () => {
  it('says plainly when an item is not counted', () => {
    expect(describeYield(null)).toContain('Not counted')
  })

  it('describes each yield type', () => {
    expect(describeYield(PRESETS_BY_ID['water-jug-4l'].yield)).toBe('4 L each')
    expect(describeYield(PRESETS_BY_ID['food-rice-kg'].yield)).toContain('3,600 kcal')
    expect(describeYield(PRESETS_BY_ID['cap-generator'].yield)).toContain('generate electricity')
  })
})
