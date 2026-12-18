'use client'

import { useState } from 'react'
import { AlertTriangle, Check, Download, RotateCcw, Trash2 } from 'lucide-react'
import { Panel } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useProfile } from '@/components/household/profile-store'
import { useInventory } from '@/components/inventory/inventory-store'
import { useMembers } from '@/components/household/members-store'
import {
  HEATING_LABEL,
  HEATING_NEEDS_POWER,
  INSULATION_LABEL,
  type HeatingType,
  type InsulationLevel,
} from '@/lib/household/profile'
import { TARGET_TIERS } from '@/lib/engine/targets'
import type { UnitSystem } from '@/lib/engine/units'

export function HouseholdSettings() {
  const { profile, update, loading } = useProfile()
  const { records, clearAll } = useInventory()
  const { members, removeMember } = useMembers()
  const [confirmReset, setConfirmReset] = useState(false)

  if (loading) {
    return (
      <Panel title="Settings">
        <p className="py-12 text-center text-xs text-muted-foreground" role="status">Loading…</p>
      </Panel>
    )
  }

  function exportBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      members,
      inventory: records,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resilience-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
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
          <Field label="Heating method" htmlFor="st-heat">
            <Select
              value={profile.heatingType}
              onValueChange={(v) => void update({ heatingType: v as HeatingType })}
            >
              <SelectTrigger id="st-heat" className="h-8 w-full text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(HEATING_LABEL) as HeatingType[]).map((h) => (
                  <SelectItem key={h} value={h}>{HEATING_LABEL[h]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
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

        {HEATING_NEEDS_POWER[profile.heatingType] && (
          <p className="mt-4 flex items-start gap-2 rounded-md border border-high/25 bg-high/5 p-3 text-[11px] leading-relaxed">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-high" aria-hidden="true" />
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground">Your heating depends on electricity. </span>
              In an outage you have no heat unless you can run it from backup power or have a second
              heat source.
            </span>
          </p>
        )}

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
