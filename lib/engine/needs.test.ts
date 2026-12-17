import { describe, expect, it } from 'vitest'
import type { Member } from '@/lib/members'
import {
  caloriesRequiredForTarget,
  householdDailyNeeds,
  memberDailyNeeds,
  waterRequiredForTarget,
} from './needs'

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

describe('memberDailyNeeds', () => {
  it('gives an adult 2 L drinking plus 2 L hygiene', () => {
    const n = memberDailyNeeds(member())
    expect(n.drinkingWaterL).toBe(2)
    expect(n.hygieneWaterL).toBe(2)
    expect(n.totalWaterL).toBe(4)
    expect(n.kcal).toBe(2200)
  })

  it('scales a child below an adult', () => {
    const n = memberDailyNeeds(member({ role: 'child', age: 9 }))
    expect(n.totalWaterL).toBe(3)
    expect(n.kcal).toBe(1800)
  })

  it('treats seniors as adults for water but lower for calories', () => {
    const n = memberDailyNeeds(member({ role: 'senior', age: 74 }))
    expect(n.totalWaterL).toBe(4)
    expect(n.kcal).toBe(1900)
  })

  it('raises drinking water in heat but leaves hygiene alone', () => {
    const n = memberDailyNeeds(member(), { climate: 'hot' })
    expect(n.drinkingWaterL).toBe(3)
    expect(n.hygieneWaterL).toBe(2)
  })

  it('raises calories for manual labour', () => {
    const n = memberDailyNeeds(member(), { exertion: 'active' })
    expect(n.kcal).toBe(2750)
  })

  it('cuts hygiene water under rationing but never drinking water', () => {
    const n = memberDailyNeeds(member(), { rationing: true })
    expect(n.drinkingWaterL).toBe(2)
    expect(n.hygieneWaterL).toBe(0.8)
  })

  it('explains itself', () => {
    expect(memberDailyNeeds(member()).basis).toContain('2 L drinking')
    expect(memberDailyNeeds(member(), { climate: 'hot' }).basis).toContain('hot climate')
  })

  describe('pets', () => {
    it('scales water by body mass', () => {
      const dog = memberDailyNeeds(member({ role: 'pet', weightKg: 32 }))
      expect(dog.totalWaterL).toBeCloseTo(1.76, 2)
    })

    it('distinguishes a cat from a large dog, which a flat allowance cannot', () => {
      const cat = memberDailyNeeds(member({ role: 'pet', weightKg: 4 }))
      const dog = memberDailyNeeds(member({ role: 'pet', weightKg: 40 }))
      expect(dog.totalWaterL / cat.totalWaterL).toBeCloseTo(10, 5)
    })

    it('falls back to an assumed mass and says so', () => {
      const n = memberDailyNeeds(member({ role: 'pet' }))
      expect(n.totalWaterL).toBeGreaterThan(0)
      expect(n.basis).toContain('weight not recorded')
    })

    it('contributes no human calories', () => {
      expect(memberDailyNeeds(member({ role: 'pet', weightKg: 32 })).kcal).toBe(0)
    })
  })
})

describe('householdDailyNeeds', () => {
  // The app's demo household: 2 adults, 1 child, 1 senior, 1 dog.
  const household: Member[] = [
    member({ id: 'a1', name: 'Dana', role: 'adult' }),
    member({ id: 'a2', name: 'Ian', role: 'adult' }),
    member({ id: 'c1', name: 'Ava', role: 'child', age: 9 }),
    member({ id: 's1', name: 'Ruth', role: 'senior', age: 74 }),
    member({ id: 'p1', name: 'Bear', role: 'pet', weightKg: 32 }),
  ]

  it('aggregates water across people and pets', () => {
    const n = householdDailyNeeds(household)
    // 2 adults (4 L each) + child (3) + senior (4) + 32 kg dog (1.76) = 16.76
    expect(n.totalWaterL).toBeCloseTo(16.76, 2)
  })

  it('aggregates calories from people only', () => {
    const n = householdDailyNeeds(household)
    expect(n.kcal).toBe(2200 + 2200 + 1800 + 1900)
  })

  it('counts people and pets separately', () => {
    const n = householdDailyNeeds(household)
    expect(n.peopleCount).toBe(4)
    expect(n.petCount).toBe(1)
  })

  it('exposes a per-member breakdown for explainability', () => {
    const n = householdDailyNeeds(household)
    expect(n.perMember).toHaveLength(5)
    expect(n.perMember.map((m) => m.memberName)).toContain('Ruth')
  })

  it('handles an empty household without dividing by zero', () => {
    const n = householdDailyNeeds([])
    expect(n.totalWaterL).toBe(0)
    expect(n.kcal).toBe(0)
    expect(n.basis).toBe('No household members recorded')
  })

  it('is the single source of truth for household size', () => {
    // Guards the bug this replaces: HOUSEHOLD.members said 4 while
    // SEED_MEMBERS had 5 entries and the simulator defaulted to its own 4.
    expect(householdDailyNeeds(household).peopleCount + householdDailyNeeds(household).petCount)
      .toBe(household.length)
  })
})

describe('target requirements', () => {
  const household = [member({ id: 'a1' }), member({ id: 'a2' })]
  const needs = householdDailyNeeds(household)

  it('scales with the user-selected target rather than a baked-in default', () => {
    expect(waterRequiredForTarget(needs, 3)).toBe(24)
    expect(waterRequiredForTarget(needs, 7)).toBe(56)
    expect(waterRequiredForTarget(needs, 30)).toBe(240)
  })

  it('scales calories with the target', () => {
    expect(caloriesRequiredForTarget(needs, 7)).toBe(2200 * 2 * 7)
  })

  it('treats a nonsensical negative target as zero', () => {
    expect(waterRequiredForTarget(needs, -5)).toBe(0)
  })
})
