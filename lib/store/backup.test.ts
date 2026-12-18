import { describe, expect, it } from 'vitest'
import { backupFilename, buildBackup, parseBackup } from './backup'
import { DEFAULT_PROFILE } from '@/lib/household/profile'
import type { Member } from '@/lib/members'
import type { InventoryRecord } from '@/lib/inventory/item'

const member: Member = {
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
}

const record: InventoryRecord = {
  id: 'i1',
  name: 'Water jug',
  category: 'Water',
  quantity: 4,
  unit: 'jugs',
  target: null,
  location: '',
  expires: null,
  lastChecked: null,
  notes: '',
  yield: { type: 'water', litresPerUnit: 4 },
  yieldSource: 'preset',
}

describe('round trip', () => {
  it('survives export and reimport unchanged', () => {
    const json = JSON.stringify(buildBackup(DEFAULT_PROFILE, [member], [record]))
    const result = parseBackup(json)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.members).toHaveLength(1)
    expect(result.backup.inventory).toHaveLength(1)
    expect(result.backup.inventory[0].yield).toEqual({ type: 'water', litresPerUnit: 4 })
    expect(result.backup.profile?.targetDays).toBe(DEFAULT_PROFILE.targetDays)
  })
})

describe('rejecting bad input', () => {
  // A corrupt file must never be allowed to overwrite good data, and must
  // never crash — this runs against whatever a user happens to pick.
  it('rejects malformed JSON with a message, not an exception', () => {
    const result = parseBackup('{not json')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('valid JSON')
  })

  it('rejects JSON that is not an object', () => {
    expect(parseBackup('42').ok).toBe(false)
    expect(parseBackup('null').ok).toBe(false)
    expect(parseBackup('"hello"').ok).toBe(false)
  })

  it('rejects a file that is not one of ours', () => {
    const result = parseBackup(JSON.stringify({ some: 'other', data: true }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('not a Resilience backup')
  })

  it('rejects an empty backup rather than wiping everything', () => {
    const result = parseBackup(
      JSON.stringify({ format: 'resilience-backup', version: 1, members: [], inventory: [] }),
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('empty')
  })
})

describe('partial recovery', () => {
  it('keeps good entries and skips malformed ones', () => {
    const result = parseBackup(
      JSON.stringify({
        format: 'resilience-backup',
        version: 1,
        members: [member, { id: 'bad' }, null, 'nonsense'],
        inventory: [record],
      }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.members).toHaveLength(1)
    expect(result.warnings.some((w) => w.includes('member entries were malformed'))).toBe(true)
  })

  it('warns when the backup came from a newer version', () => {
    const result = parseBackup(
      JSON.stringify({ format: 'resilience-backup', version: 99, members: [member], inventory: [] }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.warnings.some((w) => w.includes('newer version'))).toBe(true)
  })

  it('tolerates missing collections', () => {
    const result = parseBackup(
      JSON.stringify({ format: 'resilience-backup', version: 1, members: [member] }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.inventory).toEqual([])
  })
})

describe('backupFilename', () => {
  it('includes the date so successive backups do not collide', () => {
    expect(backupFilename(new Date(2026, 11, 16))).toBe('resilience-backup-2026-12-16.json')
  })

  it('zero-pads single-digit months and days', () => {
    expect(backupFilename(new Date(2027, 0, 5))).toBe('resilience-backup-2027-01-05.json')
  })
})
