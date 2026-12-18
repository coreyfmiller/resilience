/**
 * Export and restore.
 *
 * Local-first means the device is the only copy, so a backup path is not a
 * convenience — it is the difference between a browser clearing its storage
 * being an inconvenience or a total loss. Safari evicts after about a week of
 * not visiting, and a preparedness app is opened rarely by design.
 */

import type { Member } from '@/lib/members'
import type { InventoryRecord } from '@/lib/inventory/item'
import type { HouseholdProfile } from '@/lib/household/profile'
import { SCHEMA_VERSION } from './local-store'

export type Backup = {
  format: 'resilience-backup'
  version: number
  exportedAt: string
  profile: HouseholdProfile | null
  members: Member[]
  inventory: InventoryRecord[]
}

export function buildBackup(
  profile: HouseholdProfile | null,
  members: Member[],
  inventory: InventoryRecord[],
): Backup {
  return {
    format: 'resilience-backup',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profile,
    members,
    inventory,
  }
}

export type ParseResult =
  | { ok: true; backup: Backup; warnings: string[] }
  | { ok: false; error: string }

/**
 * Validate an uploaded file before letting it near stored data.
 *
 * Deliberately strict about shape and lenient about extra fields, so a backup
 * from a newer version still restores what it can rather than failing whole.
 * Never throws — a corrupt file must produce a message, not a crash.
 */
export function parseBackup(raw: string): ParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'That file does not contain a backup object.' }
  }

  const candidate = parsed as Partial<Backup>
  if (candidate.format !== 'resilience-backup') {
    return {
      ok: false,
      error: 'That file is not a Resilience backup. Expected a file exported from this app.',
    }
  }

  const warnings: string[] = []
  if (typeof candidate.version === 'number' && candidate.version > SCHEMA_VERSION) {
    warnings.push(
      `This backup was made by a newer version (${candidate.version} vs ${SCHEMA_VERSION}). Anything unrecognised will be ignored.`,
    )
  }

  const members = Array.isArray(candidate.members)
    ? candidate.members.filter(isMemberish)
    : []
  const inventory = Array.isArray(candidate.inventory)
    ? candidate.inventory.filter(isRecordish)
    : []

  if (Array.isArray(candidate.members) && members.length !== candidate.members.length) {
    warnings.push(`${candidate.members.length - members.length} member entries were malformed and skipped.`)
  }
  if (Array.isArray(candidate.inventory) && inventory.length !== candidate.inventory.length) {
    warnings.push(
      `${candidate.inventory.length - inventory.length} inventory entries were malformed and skipped.`,
    )
  }

  if (members.length === 0 && inventory.length === 0 && !candidate.profile) {
    return { ok: false, error: 'That backup is empty — nothing to restore.' }
  }

  return {
    ok: true,
    warnings,
    backup: {
      format: 'resilience-backup',
      version: typeof candidate.version === 'number' ? candidate.version : 1,
      exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : '',
      profile: (candidate.profile as HouseholdProfile | undefined) ?? null,
      members,
      inventory,
    },
  }
}

function isMemberish(value: unknown): value is Member {
  if (typeof value !== 'object' || value === null) return false
  const m = value as Partial<Member>
  return typeof m.id === 'string' && typeof m.name === 'string' && typeof m.role === 'string'
}

function isRecordish(value: unknown): value is InventoryRecord {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Partial<InventoryRecord>
  return typeof r.id === 'string' && typeof r.name === 'string' && typeof r.quantity === 'number'
}

/** Filename with the date, so successive backups do not overwrite each other. */
export function backupFilename(date = new Date()): string {
  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return `resilience-backup-${iso}.json`
}
