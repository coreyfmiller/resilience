'use client'

import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Segmented } from '@/components/riq/primitives'
import { MOBILITY_LABEL, ROLE_LABEL, type Medication, type Member, type MemberRole, type Mobility } from '@/lib/members'

const ROLES = Object.keys(ROLE_LABEL) as MemberRole[]
const MOBILITIES = Object.keys(MOBILITY_LABEL) as Mobility[]

const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const splitList = (v: string) =>
  v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)

const blankMember = (): Member => ({
  id: newId('mem'),
  name: '',
  role: 'adult',
  age: 30,
  mobility: 'independent',
  dietary: [],
  conditions: [],
  medications: [],
  powerDependent: '',
  notes: '',
})

export function MemberFormDialog({
  open,
  onOpenChange,
  member,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: Member | null
  onSave: (member: Member) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {open && (
          <MemberForm
            key={member?.id ?? 'new'}
            initial={member ?? blankMember()}
            isNew={!member}
            onCancel={() => onOpenChange(false)}
            onSave={(m) => {
              onSave(m)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function MemberForm({
  initial,
  isNew,
  onCancel,
  onSave,
}: {
  initial: Member
  isNew: boolean
  onCancel: () => void
  onSave: (member: Member) => void
}) {
  const [draft, setDraft] = useState(initial)
  const [dietary, setDietary] = useState(initial.dietary.join(', '))
  const [conditions, setConditions] = useState(initial.conditions.join(', '))
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof Member>(key: K, value: Member[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const updateMed = (id: string, patch: Partial<Medication>) =>
    set(
      'medications',
      draft.medications.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    )

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return setError('Name is required.')
    if (!Number.isFinite(draft.age) || draft.age < 0 || draft.age > 120) return setError('Age must be between 0 and 120.')
    const medications = draft.medications
      .map((m) => ({ ...m, name: m.name.trim(), supplyDays: Math.max(0, Math.min(999, Math.round(m.supplyDays || 0))) }))
      .filter((m) => m.name)
    onSave({
      ...draft,
      name: name.slice(0, 60),
      dietary: splitList(dietary),
      conditions: splitList(conditions),
      medications,
      powerDependent: draft.powerDependent.trim().slice(0, 80),
      notes: draft.notes.trim().slice(0, 500),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <DialogHeader>
        <DialogTitle>{isNew ? 'Add family member' : `Edit ${initial.name}`}</DialogTitle>
        <DialogDescription>
          Needs entered here drive water, food and medication targets across your plan.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-[1fr_96px]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="member-name">Name</Label>
          <Input
            id="member-name"
            value={draft.name}
            maxLength={60}
            autoFocus
            onChange={(e) => set('name', e.target.value)}
            aria-invalid={error === 'Name is required.' || undefined}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="member-age">Age</Label>
          <Input
            id="member-age"
            type="number"
            min={0}
            max={120}
            value={Number.isNaN(draft.age) ? '' : draft.age}
            onChange={(e) => set('age', e.target.valueAsNumber)}
          />
        </div>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Type</legend>
        <Segmented
          label="Member type"
          value={draft.role}
          onChange={(v) => set('role', v)}
          options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
        />
      </fieldset>

      {draft.role === 'pet' && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="member-weight">Weight (kg)</Label>
          <Input
            id="member-weight"
            type="number"
            min={0}
            max={120}
            step="0.5"
            value={draft.weightKg ?? ''}
            placeholder="e.g. 32"
            onChange={(e) =>
              set('weightKg', Number.isNaN(e.target.valueAsNumber) ? undefined : e.target.valueAsNumber)
            }
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Water needs scale with body mass — a 40 kg dog drinks roughly ten times what a 4 kg cat
            does. Left blank, the app assumes 20 kg and says so.
          </p>
        </div>
      )}

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Mobility during evacuation</legend>
        <Segmented
          label="Mobility"
          value={draft.mobility}
          onChange={(v) => set('mobility', v)}
          options={MOBILITIES.map((m) => ({ value: m, label: MOBILITY_LABEL[m] }))}
        />
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="member-conditions">Medical conditions</Label>
          <Input
            id="member-conditions"
            placeholder="e.g. Diabetes, Asthma"
            value={conditions}
            onChange={(e) => setConditions(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Separate with commas</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="member-dietary">Dietary needs & allergies</Label>
          <Input
            id="member-dietary"
            placeholder="e.g. Gluten-free, Peanut allergy"
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Separate with commas</p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="member-power">Power-dependent equipment</Label>
        <Input
          id="member-power"
          placeholder="e.g. CPAP, oxygen concentrator, powered wheelchair"
          value={draft.powerDependent}
          maxLength={80}
          onChange={(e) => set('powerDependent', e.target.value)}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <legend className="text-sm font-medium">Medications</legend>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              set('medications', [
                ...draft.medications,
                { id: newId('med'), name: '', supplyDays: 30, refrigerated: false },
              ])
            }
          >
            <Plus aria-hidden="true" /> Add medication
          </Button>
        </div>
        {draft.medications.length === 0 ? (
          <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">No medications recorded.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {draft.medications.map((med, i) => (
              <li key={med.id} className="flex flex-wrap items-end gap-2 rounded-md border bg-surface p-2.5">
                <div className="flex min-w-40 flex-1 flex-col gap-1">
                  <Label htmlFor={`med-name-${med.id}`} className="text-xs">
                    Medication {i + 1}
                  </Label>
                  <Input
                    id={`med-name-${med.id}`}
                    value={med.name}
                    maxLength={60}
                    onChange={(e) => updateMed(med.id, { name: e.target.value })}
                  />
                </div>
                <div className="flex w-24 flex-col gap-1">
                  <Label htmlFor={`med-days-${med.id}`} className="text-xs">
                    Days on hand
                  </Label>
                  <Input
                    id={`med-days-${med.id}`}
                    type="number"
                    min={0}
                    value={Number.isNaN(med.supplyDays) ? '' : med.supplyDays}
                    onChange={(e) => updateMed(med.id, { supplyDays: e.target.valueAsNumber })}
                  />
                </div>
                <div className="flex h-9 items-center gap-2">
                  <Checkbox
                    id={`med-fridge-${med.id}`}
                    checked={med.refrigerated}
                    onCheckedChange={(c) => updateMed(med.id, { refrigerated: c === true })}
                  />
                  <Label htmlFor={`med-fridge-${med.id}`} className="text-xs font-normal">
                    Refrigerated
                  </Label>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove medication ${i + 1}`}
                  onClick={() => set('medications', draft.medications.filter((m) => m.id !== med.id))}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="member-notes">Notes</Label>
        <Textarea
          id="member-notes"
          rows={2}
          maxLength={500}
          placeholder="School, workplace, care instructions..."
          value={draft.notes}
          onChange={(e) => set('notes', e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{isNew ? 'Add member' : 'Save changes'}</Button>
      </DialogFooter>
    </form>
  )
}
