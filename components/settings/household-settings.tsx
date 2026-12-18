'use client'

import { useRef, useState } from 'react'
import { AlertTriangle, Check, Download, Info, RotateCcw, Trash2, Upload } from 'lucide-react'
import { backupFilename, buildBackup, parseBackup } from '@/lib/store/backup'
import { Panel } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useProfile } from '@/components/household/profile-store'
import { useInventory } from '@/components/inventory/inventory-store'
import { useMembers } from '@/components/household/members-store'
import { INSULATION_LABEL, type InsulationLevel } from '@/lib/household/profile'
import { HeatingEditor } from '@/components/household/heating-editor'
import { WaterEditor } from '@/components/household/water-editor'
import { TARGET_TIERS } from '@/lib/engine/targets'
import type { UnitSystem } from '@/lib/engine/units'

type RestoreState =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'exported' }
  | { kind: 'restored'; message: string; warnings: string[] }
  | { kind: 'error'; message: string }

export function HouseholdSettings() {
  const { profile, update, loading } = useProfile()
  const { records, clearAll, replaceAll: replaceAllRecords } = useInventory()
  const { members, removeMember, replaceAll: replaceAllMembers } = useMembers()
  const [confirmReset, setConfirmReset] = useState(false)
  const [restore, setRestore] = useState<RestoreState>({ kind: 'idle' })
  const fileInput = useRef<HTMLInputElement>(null)

  if (loading) {
    return (
      <Panel title="Settings">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">Loading…</p>
      </Panel>
    )
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(buildBackup(profile, members, records), null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = backupFilename()
    a.click()
    URL.revokeObjectURL(url)
    setRestore({ kind: 'exported' })
  }

  async function importBackup(file: File) {
    setRestore({ kind: 'working' })
    const result = parseBackup(await file.text())
    if (!result.ok) {
      setRestore({ kind: 'error', message: result.error })
      return
    }

    const { backup } = result
    try {
      // Replace rather than merge: restoring a backup should reproduce the
      // state it captured, not blend it with whatever is here now.
      await replaceAllRecords(backup.inventory)
      await replaceAllMembers(backup.members)
      if (backup.profile) await update({ ...backup.profile, onboardingComplete: true })
      setRestore({
        kind: 'restored',
        message: `Restored ${backup.members.length} member${backup.members.length === 1 ? '' : 's'} and ${backup.inventory.length} item${backup.inventory.length === 1 ? '' : 's'}.`,
        warnings: result.warnings,
      })
    } catch (e) {
      setRestore({ kind: 'error', message: e instanceof Error ? e.message : 'Restore failed.' })
    }
  }

  async function resetEverything() {
    await clearAll()
    await Promise.all(members.map((m) => removeMember(m.id)))
    await update({ onboardingComplete: false })
    setConfirmReset(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Household" description="Used by every calculation in the app.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Household name" htmlFor="st-name">
            <Input
              id="st-name"
              value={profile.name}
              onChange={(e) => void update({ name: e.target.value })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Location" htmlFor="st-loc" hint="Display only — never looked up or sent.">
            <Input
              id="st-loc"
              value={profile.location}
              onChange={(e) => void update({ location: e.target.value })}
              placeholder="City, state or province"
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Units" htmlFor="st-units">
            <Select
              value={profile.unitSystem}
              onValueChange={(v) => void update({ unitSystem: v as UnitSystem })}
            >
              <SelectTrigger id="st-units" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="metric">Metric (litres, °C, kg)</SelectItem>
                <SelectItem value="us">US (gallons, °F, lb)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Preparedness target" htmlFor="st-target">
            <Select
              value={String(profile.targetDays)}
              onValueChange={(v) => void update({ targetDays: Number(v) })}
            >
              <SelectTrigger id="st-target" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TARGET_TIERS.map((t) => (
                  <SelectItem key={t.id} value={String(t.days)}>
                    {t.name} — {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Panel>

      <Panel title="Your home" description="Drives the heating and power estimates.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Insulation" htmlFor="st-ins">
            <Select
              value={profile.insulation}
              onValueChange={(v) => void update({ insulation: v as InsulationLevel })}
            >
              <SelectTrigger id="st-ins" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(INSULATION_LABEL) as InsulationLevel[]).map((i) => (
                  <SelectItem key={i} value={i}>{INSULATION_LABEL[i]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Coldest average planned for (°C)" htmlFor="st-temp">
            <Input
              id="st-temp"
              type="number"
              value={profile.planningOutdoorTempC}
              onChange={(e) => void update({ planningOutdoorTempC: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Indoor target (°C)" htmlFor="st-indoor" hint="15 °C is the safe shelter minimum, not a comfort level.">
            <Input
              id="st-indoor"
              type="number"
              value={profile.indoorTargetC}
              onChange={(e) => void update({ indoorTargetC: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Essential electricity (kWh/day)" htmlFor="st-load">
            <Input
              id="st-load"
              type="number"
              step="0.5"
              min={0}
              value={profile.essentialLoadKwh}
              onChange={(e) => void update({ essentialLoadKwh: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Climate" htmlFor="st-climate" hint="Hot conditions raise drinking water needs by half.">
            <Select
              value={profile.climate}
              onValueChange={(v) => void update({ climate: v as 'temperate' | 'hot' })}
            >
              <SelectTrigger id="st-climate" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="temperate">Temperate</SelectItem>
                <SelectItem value="hot">Hot</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-md border bg-surface p-3">
          <input
            type="checkbox"
            checked={profile.hasWaterSource}
            onChange={(e) => void update({ hasWaterSource: e.target.checked })}
            className="mt-0.5 size-3.5 accent-primary"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-medium">I have a water source I could draw from</span>
            <span className="text-[11px] leading-relaxed text-muted-foreground">
              Without one, filters and purification tablets do not count as stored water.
            </span>
          </span>
        </label>
      </Panel>

      <Panel
        title="Heating"
        description="Select everything you have. Backups are what matter in an outage."
      >
        <HeatingEditor />
      </Panel>

      <Panel
        title="Water"
        description="Reserves you already have, freezing risk, and what your treatment actually covers."
      >
        <WaterEditor />
      </Panel>

      <Panel
        title="Your data"
        description="Everything is stored on this device only. Nothing is uploaded."
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 rounded-md border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-xs font-semibold">Export a backup</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                A browser can clear local data — Safari does so after about a week of not visiting.
                Keep a copy somewhere you would still have it in an emergency.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={exportBackup} className="shrink-0">
              <Download data-icon="inline-start" /> Export JSON
            </Button>
          </div>

          <div className="flex flex-col gap-2 rounded-md border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-xs font-semibold">Restore from a backup</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Replaces everything currently stored with the contents of the file.
              </p>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importBackup(file)
                e.target.value = ''
              }}
            />
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              disabled={restore.kind === 'working'}
              onClick={() => fileInput.current?.click()}
            >
              <Upload data-icon="inline-start" />
              {restore.kind === 'working' ? 'Restoring…' : 'Choose file'}
            </Button>
          </div>

          {restore.kind === 'error' && (
            <p className="flex items-start gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 text-[11px]">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-critical" aria-hidden="true" />
              <span>
                <span className="font-semibold text-critical">Restore failed. </span>
                <span className="text-muted-foreground">{restore.message}</span>
              </span>
            </p>
          )}

          {restore.kind === 'exported' && (
            <p className="flex items-start gap-2 rounded-md border border-normal/30 bg-normal/5 p-3 text-[11px]">
              <Check className="mt-0.5 size-3.5 shrink-0 text-normal" aria-hidden="true" />
              <span className="text-muted-foreground">
                Backup downloaded. Keep a copy somewhere you would still reach it in an emergency —
                a printed copy of the essentials is not a bad idea either.
              </span>
            </p>
          )}

          {restore.kind === 'restored' && (
            <div className="flex flex-col gap-1.5 rounded-md border border-normal/30 bg-normal/5 p-3 text-[11px]">
              <p className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-normal" aria-hidden="true" />
                <span>
                  <span className="font-semibold text-normal">Restored. </span>
                  <span className="text-muted-foreground">{restore.message}</span>
                </span>
              </p>
              {restore.warnings.map((w) => (
                <p key={w} className="flex items-start gap-2 pl-5.5 text-muted-foreground">
                  <Info className="mt-0.5 size-3 shrink-0 text-info" aria-hidden="true" />
                  {w}
                </p>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 rounded-md border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-xs font-semibold">Run setup again</p>
              <p className="text-[11px] text-muted-foreground">Keeps your data, reopens the setup steps.</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              onClick={() => void update({ onboardingComplete: false })}
            >
              <RotateCcw data-icon="inline-start" /> Restart setup
            </Button>
          </div>

          <div className="flex flex-col gap-2 rounded-md border border-critical/30 bg-critical/5 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-xs font-semibold text-critical">Delete everything</p>
              <p className="text-[11px] text-muted-foreground">
                Removes {members.length} member{members.length === 1 ? '' : 's'} and {records.length}{' '}
                inventory item{records.length === 1 ? '' : 's'}. This cannot be undone.
              </p>
            </div>
            {confirmReset ? (
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => setConfirmReset(false)}>Cancel</Button>
                <Button size="sm" variant="destructive" onClick={() => void resetEverything()}>
                  <Check data-icon="inline-start" /> Confirm
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="destructive" className="shrink-0" onClick={() => setConfirmReset(true)}>
                <Trash2 data-icon="inline-start" /> Delete
              </Button>
            )}
          </div>
        </div>
      </Panel>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs">{label}</Label>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}
