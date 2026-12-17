/**
 * Daily household requirements, derived from who actually lives there.
 *
 * Pure: no clock, no I/O, no React. Everything in SI.
 *
 * Each result carries a `basis` explaining how it was reached. A tool that
 * tells a family they have four days of water and cannot say why is not worth
 * trusting, so explainability is a product requirement, not debug output.
 */

import type { Member, MemberRole } from '@/lib/members'
import {
  KCAL_BY_ROLE,
  PET_ASSUMED_KG,
  WATER_DRINKING_ADULT,
  WATER_HYGIENE_ADULT,
  WATER_PET_PER_KG,
  WATER_ROLE_FACTOR,
} from './constants'
import { round } from './units'

/* ---------- Conditions that change requirements ---------- */

export type NeedsContext = {
  /**
   * Hot conditions raise drinking water needs substantially. Emergency guidance
   * is explicit that a gallon a day is a floor, not an allowance, in heat.
   */
  climate?: 'temperate' | 'hot'
  /**
   * Sheltering in place with no power means manual labour — hauling water,
   * splitting wood, clearing snow. `active` raises calorie needs.
   */
  exertion?: 'resting' | 'normal' | 'active'
  /** Under hard rationing, hygiene water is cut and drinking water is not. */
  rationing?: boolean
}

const DEFAULT_CONTEXT: Required<NeedsContext> = {
  climate: 'temperate',
  exertion: 'normal',
  rationing: false,
}

/** Multipliers applied to drinking water. */
const CLIMATE_WATER_FACTOR = { temperate: 1, hot: 1.5 } as const

/** Multipliers applied to calories. */
const EXERTION_KCAL_FACTOR = { resting: 0.9, normal: 1, active: 1.25 } as const

/** Fraction of hygiene water retained when rationing. */
const RATIONING_HYGIENE_FACTOR = 0.4

/* ---------- Results ---------- */

export type MemberNeeds = {
  memberId: string
  memberName: string
  role: MemberRole
  drinkingWaterL: number
  hygieneWaterL: number
  totalWaterL: number
  kcal: number
  basis: string
}

export type HouseholdNeeds = {
  drinkingWaterL: number
  hygieneWaterL: number
  totalWaterL: number
  kcal: number
  /** People only. Pets are excluded — they need water, not human calories. */
  peopleCount: number
  petCount: number
  perMember: MemberNeeds[]
  basis: string
}

/* ---------- Calculation ---------- */

function petWaterL(member: Member): { litres: number; basis: string } {
  const assumed = member.weightKg === undefined
  const mass = member.weightKg ?? PET_ASSUMED_KG.value
  const litres = mass * WATER_PET_PER_KG.value
  const basis = assumed
    ? `${round(litres, 2)} L/day at ${WATER_PET_PER_KG.value} L/kg, assuming ${mass} kg (weight not recorded — add it for an accurate figure)`
    : `${round(litres, 2)} L/day at ${WATER_PET_PER_KG.value} L/kg × ${mass} kg`
  return { litres, basis }
}

/**
 * Daily requirement for one member.
 *
 * Pets contribute water but no human calories; their food is tracked as a
 * separate supply category rather than folded into the household kcal total,
 * because kibble is not interchangeable with rice.
 */
export function memberDailyNeeds(member: Member, context: NeedsContext = {}): MemberNeeds {
  const { climate, exertion, rationing } = { ...DEFAULT_CONTEXT, ...context }

  const common = {
    memberId: member.id,
    memberName: member.name,
    role: member.role,
  }

  if (member.role === 'pet') {
    const { litres, basis } = petWaterL(member)
    return {
      ...common,
      drinkingWaterL: round(litres, 2),
      hygieneWaterL: 0,
      totalWaterL: round(litres, 2),
      kcal: 0,
      basis,
    }
  }

  const roleFactor = WATER_ROLE_FACTOR[member.role]
  const climateFactor = CLIMATE_WATER_FACTOR[climate]

  const drinking = WATER_DRINKING_ADULT.value * roleFactor * climateFactor
  const hygieneBase = WATER_HYGIENE_ADULT.value * roleFactor
  const hygiene = rationing ? hygieneBase * RATIONING_HYGIENE_FACTOR : hygieneBase

  const kcalBase = KCAL_BY_ROLE[member.role]?.value ?? KCAL_BY_ROLE.adult.value
  const kcal = kcalBase * EXERTION_KCAL_FACTOR[exertion]

  const parts = [
    `${round(drinking, 2)} L drinking`,
    `${round(hygiene, 2)} L hygiene`,
    `${round(kcal)} kcal`,
  ]
  const qualifiers = [
    roleFactor !== 1 ? `${member.role} at ${roleFactor}× adult` : null,
    climate === 'hot' ? `hot climate ${climateFactor}× drinking` : null,
    exertion !== 'normal' ? `${exertion} exertion ${EXERTION_KCAL_FACTOR[exertion]}× calories` : null,
    rationing ? `rationing cuts hygiene to ${RATIONING_HYGIENE_FACTOR}×` : null,
  ].filter(Boolean)

  return {
    ...common,
    drinkingWaterL: round(drinking, 2),
    hygieneWaterL: round(hygiene, 2),
    totalWaterL: round(drinking + hygiene, 2),
    kcal: round(kcal),
    basis: parts.join(', ') + (qualifiers.length ? ` (${qualifiers.join('; ')})` : ''),
  }
}

/**
 * Aggregate daily requirement for the whole household.
 *
 * This is the single source of truth for household size. The UI currently
 * derives it from four different places that disagree; everything should read
 * from here instead.
 */
export function householdDailyNeeds(members: Member[], context: NeedsContext = {}): HouseholdNeeds {
  const perMember = members.map((m) => memberDailyNeeds(m, context))

  const drinkingWaterL = perMember.reduce((sum, m) => sum + m.drinkingWaterL, 0)
  const hygieneWaterL = perMember.reduce((sum, m) => sum + m.hygieneWaterL, 0)
  const kcal = perMember.reduce((sum, m) => sum + m.kcal, 0)

  const peopleCount = members.filter((m) => m.role !== 'pet').length
  const petCount = members.filter((m) => m.role === 'pet').length

  const who = [
    peopleCount > 0 ? `${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}` : null,
    petCount > 0 ? `${petCount} ${petCount === 1 ? 'pet' : 'pets'}` : null,
  ]
    .filter(Boolean)
    .join(' and ')

  return {
    drinkingWaterL: round(drinkingWaterL, 2),
    hygieneWaterL: round(hygieneWaterL, 2),
    totalWaterL: round(drinkingWaterL + hygieneWaterL, 2),
    kcal: round(kcal),
    peopleCount,
    petCount,
    perMember,
    basis: members.length
      ? `${who}: ${round(drinkingWaterL + hygieneWaterL, 1)} L water and ${round(kcal)} kcal per day`
      : 'No household members recorded',
  }
}

/**
 * Total water needed to cover a target duration.
 * Exposed separately because the target is user-selected, so this is a
 * function of `targetDays` rather than a stored constant.
 */
export function waterRequiredForTarget(needs: HouseholdNeeds, targetDays: number): number {
  return round(needs.totalWaterL * Math.max(0, targetDays), 1)
}

/** Total calories needed to cover a target duration. */
export function caloriesRequiredForTarget(needs: HouseholdNeeds, targetDays: number): number {
  return round(needs.kcal * Math.max(0, targetDays))
}
