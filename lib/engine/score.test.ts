import { describe, expect, it } from 'vitest'
import type { Member } from '@/lib/members'
import { householdDailyNeeds } from './needs'
import { aggregateSupply } from './supply'
import { computeEndurance, type DwellingProfile } from './endurance'
import { nextMilestone, scorePreparedness, tierStatus, RESOURCE_WEIGHT } from './score'
import { recordFromPreset, toSupplyItems } from '@/lib/inventory/item'

function member(overrides: Partial<Member> = {}): Member {
  return {
    id: 'm1',
    name: 'Test',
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

const DWELLING: DwellingProfile = {
  insulation: 'average',
  outdoorTempC: -10,
  essentialLoadKwh: 3,
  // Heating appliances live on the profile, so a wood stove is declared here
  // rather than added to inventory.
  heatSources: [{ id: 'h1', type: 'wood-stove', isPrimary: true }],
  backupPowerKw: 0,
}

/** Two adults, no medication — keeps the arithmetic easy to follow. */
const COUPLE: Member[] = [member({ id: 'a', name: 'A' }), member({ id: 'b', name: 'B' })]

function scoreFor(presets: [string, number][], targetDays: number, members = COUPLE) {
  const needs = householdDailyNeeds(members)
  const availability = aggregateSupply(
    toSupplyItems(presets.map(([id, qty]) => recordFromPreset(id, qty))),
  )
  const endurance = computeEndurance(members, needs, availability, DWELLING, targetDays)
  return { endurance, score: scorePreparedness(endurance, targetDays) }
}

describe('weights', () => {
  it('sum to 100 so the score is a true percentage', () => {
    expect(Object.values(RESOURCE_WEIGHT).reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('rank water and heat above food', () => {
    // Dehydration kills in days, starvation in weeks.
    expect(RESOURCE_WEIGHT.water).toBeGreaterThan(RESOURCE_WEIGHT.food)
    expect(RESOURCE_WEIGHT.heat).toBeGreaterThan(RESOURCE_WEIGHT.food)
  })
})

describe('scorePreparedness', () => {
  it('scores an empty household at zero', () => {
    const { score } = scoreFor([], 3)
    expect(score.score).toBe(0)
  })

  it('is relative to the selected target, not absolute', () => {
    // Same supplies, different targets, different scores. The old fixture
    // stored a bare 68 that meant nothing without a target.
    const supplies: [string, number][] = [
      ['water-jug-4l', 10],
      ['food-rice-kg', 10],
      ['san-waste-bag', 20],
      ['san-bucket-kit', 1],
      ['fuel-wood-cord', 2],
      ['cap-wood-stove', 1],
    ]
    const at3 = scoreFor(supplies, 3).score.score
    const at90 = scoreFor(supplies, 90).score.score
    expect(at3).toBeGreaterThan(at90)
  })

  it('caps the score when a life-critical resource is at zero', () => {
    // Abundant food and heat, no water at all. Must not read as well prepared.
    const { score } = scoreFor(
      [
        ['food-rice-kg', 200],
        ['fuel-wood-cord', 6],
        ['cap-wood-stove', 1],
        ['san-waste-bag', 200],
        ['san-bucket-kit', 1],
      ],
      30,
    )
    expect(score.score).toBeLessThanOrEqual(40)
    expect(score.cappedReason).toContain('at zero')
  })

  it('names which resource caused the cap', () => {
    const { score } = scoreFor([['food-rice-kg', 200]], 30)
    expect(score.cappedReason?.toLowerCase()).toContain('water')
  })

  it('does not cap when every life-critical resource has something', () => {
    const { score } = scoreFor(
      [
        ['water-jug-4l', 100],
        ['food-rice-kg', 100],
        ['san-waste-bag', 200],
        ['san-bucket-kit', 1],
        ['fuel-wood-cord', 4],
        ['cap-wood-stove', 1],
        ['power-station-1kwh', 10],
      ],
      3,
    )
    expect(score.cappedReason).toBeUndefined()
    expect(score.score).toBeGreaterThan(40)
  })

  it('orders resources worst-coverage first', () => {
    const { score } = scoreFor([['water-jug-4l', 50]], 30)
    const coverages = score.resources.map((r) => r.coverage)
    expect([...coverages].sort((a, b) => a - b)).toEqual(coverages)
  })

  it('reports the shortfall in days per resource', () => {
    const { score } = scoreFor([['water-jug-4l', 10]], 30)
    const water = score.resources.find((r) => r.resource === 'water')!
    // 40 L over 8 L/day for two adults = 5 days, so 25 short of 30.
    expect(water.days).toBeCloseTo(5, 1)
    expect(water.shortfallDays).toBeCloseTo(25, 1)
  })

  it('excludes inapplicable resources from the weighting', () => {
    // Nobody here takes medication, so medical must not earn or cost points.
    // Counting it as 100% gave an empty household a score of 15.
    const { score } = scoreFor([['water-jug-4l', 10]], 30)
    const medical = score.resources.find((r) => r.resource === 'medical')!
    expect(medical.applicable).toBe(false)
    expect(medical.shortfallDays).toBe(0)
  })

  it('counts medical once someone actually depends on it', () => {
    const withMeds = [
      member({ id: 'a', name: 'A' }),
      member({
        id: 'b',
        name: 'B',
        medications: [{ id: 'd', name: 'Insulin', supplyDays: 10, refrigerated: true }],
      }),
    ]
    const { score } = scoreFor([['water-jug-4l', 10]], 30, withMeds)
    const medical = score.resources.find((r) => r.resource === 'medical')!
    expect(medical.applicable).toBe(true)
  })

  it('never exceeds 100 or drops below 0', () => {
    const generous = scoreFor(
      [
        ['water-barrel-200l', 50],
        ['food-rice-kg', 500],
        ['san-waste-bag', 1000],
        ['san-bucket-kit', 1],
        ['fuel-wood-cord', 20],
        ['cap-wood-stove', 1],
        ['power-station-1kwh', 50],
      ],
      3,
    ).score.score
    expect(generous).toBeLessThanOrEqual(100)
    expect(generous).toBeGreaterThanOrEqual(0)
  })
})

describe('tier ladder', () => {
  it('marks lower tiers reached and higher ones not', () => {
    const { endurance } = scoreFor(
      [
        ['water-jug-4l', 20],
        ['food-rice-kg', 20],
        ['san-waste-bag', 40],
        ['san-bucket-kit', 1],
        ['fuel-wood-cord', 2],
        ['cap-wood-stove', 1],
        ['power-station-1kwh', 20],
      ],
      30,
    )
    const tiers = tierStatus(endurance)
    const reached = tiers.filter((t) => t.met).map((t) => t.tier.id)
    const missed = tiers.filter((t) => !t.met).map((t) => t.tier.id)
    expect(reached).toContain('72h')
    expect(missed).toContain('365d')
    // Monotonic: no gaps where a higher tier is met but a lower one is not.
    const firstMissIndex = tiers.findIndex((t) => !t.met)
    if (firstMissIndex >= 0) {
      expect(tiers.slice(firstMissIndex).every((t) => !t.met)).toBe(true)
    }
  })

  it('reports no tier reached when endurance is zero', () => {
    const { endurance } = scoreFor([], 30)
    expect(tierStatus(endurance).every((t) => !t.met)).toBe(true)
  })

  it('points at the next milestone rather than an abstract score', () => {
    const { endurance } = scoreFor([], 30)
    expect(nextMilestone(endurance)?.id).toBe('72h')
  })
})
