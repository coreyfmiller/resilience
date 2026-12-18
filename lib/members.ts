import type { Severity } from '@/lib/severity'

export type MemberRole = 'adult' | 'child' | 'senior' | 'infant' | 'pet'
export type Mobility = 'independent' | 'assisted' | 'dependent'

export type Medication = {
  id: string
  name: string
  supplyDays: number
  refrigerated: boolean
}

export type Member = {
  id: string
  name: string
  role: MemberRole
  age: number
  mobility: Mobility
  dietary: string[]
  conditions: string[]
  medications: Medication[]
  powerDependent: string
  notes: string
  /**
   * Body mass in kilograms. Optional, and only consumed for pets, whose water
   * requirement scales with mass â€” a 4 kg cat and a 40 kg dog differ tenfold,
   * so a flat per-pet allowance is wrong for nearly every household.
   */
  weightKg?: number
}

export const ROLE_LABEL: Record<MemberRole, string> = {
  adult: 'Adult',
  child: 'Child',
  senior: 'Senior',
  infant: 'Infant',
  pet: 'Pet',
}

export const MOBILITY_LABEL: Record<Mobility, string> = {
  independent: 'Independent',
  assisted: 'Needs assistance',
  dependent: 'Fully dependent',
}

const WATER_L_PER_DAY: Record<MemberRole, number> = { adult: 4, senior: 4, child: 3, infant: 2, pet: 1 }
const KCAL_PER_DAY: Record<MemberRole, number> = { adult: 2200, senior: 1800, child: 1800, infant: 800, pet: 0 }

export function dailyNeeds(m: Member) {
  return { waterL: WATER_L_PER_DAY[m.role], kcal: KCAL_PER_DAY[m.role] }
}

export type NeedFlag = { memberId: string; memberName: string; severity: Severity; text: string }

export function memberFlags(m: Member, targetDays: number): NeedFlag[] {
  const flags: NeedFlag[] = []
  const base = { memberId: m.id, memberName: m.name }
  for (const med of m.medications) {
    if (med.supplyDays < targetDays) {
      flags.push({
        ...base,
        severity: med.supplyDays < 7 ? 'critical' : 'high',
        text: `${med.name}: ${med.supplyDays}d supply, ${targetDays - med.supplyDays}d short of target`,
      })
    }
    if (med.refrigerated) {
      flags.push({ ...base, severity: 'elevated', text: `${med.name} needs refrigeration during outages` })
    }
  }
  if (m.powerDependent.trim()) {
    flags.push({ ...base, severity: 'high', text: `Relies on powered equipment: ${m.powerDependent}` })
  }
  if (m.mobility !== 'independent') {
    flags.push({
      ...base,
      severity: m.mobility === 'dependent' ? 'high' : 'elevated',
      text: `${MOBILITY_LABEL[m.mobility]} for evacuation`,
    })
  }
  if (m.dietary.length) {
    flags.push({ ...base, severity: 'normal', text: `Dietary: ${m.dietary.join(', ')}` })
  }
  return flags
}

export function describeComposition(members: Member[]) {
  const counts = members.reduce<Partial<Record<MemberRole, number>>>((acc, m) => {
    acc[m.role] = (acc[m.role] ?? 0) + 1
    return acc
  }, {})
  const order: MemberRole[] = ['adult', 'senior', 'child', 'infant', 'pet']
  return order
    .filter((r) => counts[r])
    .map((r) => `${counts[r]} ${ROLE_LABEL[r].toLowerCase()}${counts[r]! > 1 ? 's' : ''}`)
    .join(' Â· ')
}
