'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Flame,
  Home,
  Plus,
  Target,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Panel } from '@/components/riq/primitives'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useMembers } from '@/components/household/members-store'
import { useProfile } from '@/components/household/profile-store'
import { MemberFormDialog } from '@/components/household/member-form-dialog'
import {
  HEATING_LABEL,
  HEATING_NEEDS_POWER,
  INSULATION_LABEL,
  type HeatingType,
  type InsulationLevel,
} from '@/lib/household/profile'
import { householdDailyNeeds } from '@/lib/engine/needs'
import { caloriesRequiredForTarget, waterRequiredForTarget } from '@/lib/engine/needs'
import { TARGET_TIERS } from '@/lib/engine/targets'
import { waterStorageAdvice } from '@/lib/engine/targets'
import { ROLE_LABEL, type Member } from '@/lib/members'
import { formatVolume, round } from '@/lib/engine/units'
import { cn } from '@/lib/utils'

/**
 * Setup flow.
 *
 * Ordered so the payoff arrives before the work. Household composition alone
 * yields a real answer — "30 days means 503 litres for you" — and that answer is
 * shown at step 4, before the app asks anyone to catalogue a pantry. Demanding
 * a full inventory up front is what makes people abandon tools in this category.
 *
 * Only step 1 is genuinely required. Everything else has a workable default.
 */

type StepId = 'who' | 'home' | 'goal' | 'result'

const STEPS: { id: StepId; label: string }[] = [
  { id: 'who', label: 'Who lives here' },
  { id: 'home', label: 'Your home' },
  { id: 'goal', label: 'Your goal' },
  { id: 'result', label: 'What that means' },
]

export function Onboarding() {
  const { members, saveMember, removeMember } = useMembers()
  const { profile, update } = useProfile()
  const [step, setStep] = useState<StepId>('who')
  const [editing, setEditing] = useState<Member | null>(null)
  const [adding, setAdding] = useState(false)

  const index = STEPS.findIndex((s) => s.id === step)
  const canAdvance = step !== 'who' || members.length > 0

  function next() {
    const n = STEPS[index + 1]
    if (n) setStep(n.id)
  }

  function back() {
    const p = STEPS[index - 1]
    if (p) setStep(p.id)
  }

  async function finish() {
    await update({ onboardingComplete: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Stepper current={index} />

      {step === 'who' && (
        <WhoStep
          members={members}
          onAdd={() => setAdding(true)}
          onEdit={setEditing}
          onRemove={(id) => void removeMember(id)}
        />
      )}

      {step === 'home' && <HomeStep />}

      {step === 'goal' && <GoalStep />}

      {step === 'result' && <ResultStep />}

      <div className="flex items-center justify-between gap-2">
        <Button size="sm" variant="ghost" onClick={back} disabled={index === 0}>
          <ArrowLeft data-icon="inline-start" /> Back
        </Button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void finish()}
            className="rounded-sm px-2 py-1 text-[11px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Skip setup
          </button>
          {step === 'result' ? (
            <Button size="sm" onClick={() => void finish()}>
              Finish <Check data-icon="inline-end" />
            </Button>
          ) : (
            <Button size="sm" onClick={next} disabled={!canAdvance}>
              Continue <ArrowRight data-icon="inline-end" />
            </Button>
          )}
        </div>
      </div>

      <MemberFormDialog
        open={adding || editing !== null}
        member={editing}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(false)
            setEditing(null)
          }
        }}
        onSave={(m) => void saveMember(m)}
      />
    </div>
  )
}

/* ---------- Step chrome ---------- */

function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2">
          <span
            className={cn(
              'flex items-center gap-1.5 rounded-md px-2 py-1',
              i === current
                ? 'bg-primary/10 font-semibold text-primary'
                : i < current
                  ? 'text-normal'
                  : 'text-muted-foreground',
            )}
            aria-current={i === current ? 'step' : undefined}
          >
            <span
              className={cn(
                'flex size-4 items-center justify-center rounded-full font-mono text-[9px] font-bold tabular',
                i < current
                  ? 'bg-normal text-background'
                  : i === current
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
              )}
              aria-hidden="true"
            >
              {i < current ? <Check className="size-2.5" /> : i + 1}
            </span>
            {s.label}
          </span>
          {i < STEPS.length - 1 && <span className="text-muted-foreground/40" aria-hidden="true">›</span>}
        </li>
      ))}
    </ol>
  )
}

/* ---------- Step 1: who ---------- */

function WhoStep({
  members,
  onAdd,
  onEdit,
  onRemove,
}: {
  members: Member[]
  onAdd: () => void
  onEdit: (m: Member) => void
  onRemove: (id: string) => void
}) {
  return (
    <Panel
      title="Who lives here"
      description="Water and calorie needs come from age and role, so this is the one thing the app genuinely needs."
    >
      {members.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-md border bg-surface" aria-hidden="true">
            <Users className="size-4 text-muted-foreground" />
          </span>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            Add everyone who would be sheltering here, including pets. A senior and a nine-year-old
            need very different amounts from two adults, and a 40 kg dog drinks ten times what a cat
            does.
          </p>
          <Button size="sm" onClick={onAdd}>
            <Plus data-icon="inline-start" /> Add the first person
          </Button>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {members.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-md border bg-surface p-2.5"
              >
                <button
                  type="button"
                  onClick={() => onEdit(m)}
                  className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="truncate text-xs font-semibold">{m.name}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {ROLE_LABEL[m.role]}
                    {m.role !== 'pet' && ` · age ${m.age}`}
                    {m.role === 'pet' && m.weightKg ? ` · ${m.weightKg} kg` : ''}
                    {m.medications.length > 0 && ` · ${m.medications.length} medication(s)`}
                  </span>
                </button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  onClick={() => onRemove(m.id)}
                  aria-label={`Remove ${m.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="outline" className="mt-3" onClick={onAdd}>
            <Plus data-icon="inline-start" /> Add another
          </Button>
        </>
      )}
    </Panel>
  )
}

/* ---------- Step 2: home ---------- */

function HomeStep() {
  const { profile, update } = useProfile()
  const needsPower = HEATING_NEEDS_POWER[profile.heatingType]

  return (
    <Panel title="Your home" description="These drive the heating and power estimates.">
      <div className="flex flex-col gap-5">
        <Field label="Household name" htmlFor="ob-name">
          <Input
            id="ob-name"
            value={profile.name}
            onChange={(e) => void update({ name: e.target.value })}
            placeholder="My household"
            className="h-8 text-xs"
          />
        </Field>

        <Field label="Location" htmlFor="ob-loc" hint="Display only — nothing is looked up or sent anywhere.">
          <Input
            id="ob-loc"
            value={profile.location}
            onChange={(e) => void update({ location: e.target.value })}
            placeholder="City, state or province"
            className="h-8 text-xs"
          />
        </Field>

        <Field label="How is it heated?" htmlFor="ob-heat">
          <Select
            value={profile.heatingType}
            onValueChange={(v) => void update({ heatingType: v as HeatingType })}
          >
            <SelectTrigger id="ob-heat" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(HEATING_LABEL) as HeatingType[]).map((h) => (
                <SelectItem key={h} value={h}>{HEATING_LABEL[h]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {needsPower && (
          <p className="-mt-2 flex items-start gap-1.5 rounded-sm border border-high/25 bg-high/5 p-2 text-[11px] leading-relaxed">
            <Flame className="mt-0.5 size-3 shrink-0 text-high" aria-hidden="true" />
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground">This heating needs electricity. </span>
              An oil or gas furnace still needs a powered blower, and a heat pump needs the grid
              outright. In an outage you have no heat unless you can run it from backup power or
              have a second heat source. This is the most commonly missed dependency in household
              preparedness.
            </span>
          </p>
        )}

        <Field label="How well insulated?" htmlFor="ob-ins">
          <Select
            value={profile.insulation}
            onValueChange={(v) => void update({ insulation: v as InsulationLevel })}
          >
            <SelectTrigger id="ob-ins" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(INSULATION_LABEL) as InsulationLevel[]).map((i) => (
                <SelectItem key={i} value={i}>{INSULATION_LABEL[i]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Coldest average you plan for"
          htmlFor="ob-temp"
          hint="The cold-season average, not the annual one. You prepare for the hard case."
        >
          <div className="flex items-center gap-2">
            <Input
              id="ob-temp"
              type="number"
              value={profile.planningOutdoorTempC}
              onChange={(e) => void update({ planningOutdoorTempC: Number(e.target.value) })}
              className="h-8 w-24 text-xs"
            />
            <span className="text-xs text-muted-foreground">°C</span>
          </div>
        </Field>

        <Field
          label="Essential daily electricity"
          htmlFor="ob-load"
          hint="Fridge, lights, charging, furnace fan. Roughly 3 kWh for most homes; more with a well pump or medical equipment."
        >
          <div className="flex items-center gap-2">
            <Input
              id="ob-load"
              type="number"
              step="0.5"
              min={0}
              value={profile.essentialLoadKwh}
              onChange={(e) => void update({ essentialLoadKwh: Number(e.target.value) })}
              className="h-8 w-24 text-xs"
            />
            <span className="text-xs text-muted-foreground">kWh/day</span>
          </div>
        </Field>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border bg-surface p-3">
          <input
            type="checkbox"
            checked={profile.hasWaterSource}
            onChange={(e) => void update({ hasWaterSource: e.target.checked })}
            className="mt-0.5 size-3.5 accent-primary"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-medium">I have a water source I could draw from</span>
            <span className="text-[11px] leading-relaxed text-muted-foreground">
              A well, rain capture, or a lake, river or pond within reach. This matters a lot: with a
              source, filters and purification tablets become real capacity. Without one, they treat
              water you do not have.
            </span>
          </span>
        </label>
      </div>
    </Panel>
  )
}

/* ---------- Step 3: goal ---------- */

function GoalStep() {
  const { profile, update } = useProfile()

  return (
    <Panel
      title="How long do you want to be able to last?"
      description="You can change this at any time. Each level is a genuinely different undertaking."
    >
      <ul className="flex flex-col gap-2" role="radiogroup" aria-label="Preparedness target">
        {TARGET_TIERS.map((tier) => {
          const active = profile.targetDays === tier.days
          return (
            <li key={tier.id}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => void update({ targetDays: tier.days })}
                className={cn(
                  'flex w-full flex-col gap-1 rounded-md border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'border-primary/50 bg-primary/10' : 'bg-surface hover:border-muted-foreground/30',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    {tier.name}
                    <span className="ml-2 font-mono text-[10px] text-muted-foreground tabular">
                      {tier.label}
                    </span>
                  </span>
                  {active && <Check className="size-3.5 text-primary" aria-hidden="true" />}
                </span>
                <span className="text-[11px] leading-relaxed text-muted-foreground">
                  {tier.rationale}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

/* ---------- Step 4: the payoff ---------- */

function ResultStep() {
  const { members } = useMembers()
  const { profile } = useProfile()
  const needs = householdDailyNeeds(members, {
    climate: profile.climate,
    exertion: profile.exertion,
  })
  const target = profile.targetDays
  const water = waterRequiredForTarget(needs, target)
  const kcal = caloriesRequiredForTarget(needs, target)
  const tier = TARGET_TIERS.find((t) => t.days === target) ?? TARGET_TIERS[0]
  const advice = waterStorageAdvice(needs.totalWaterL)
  const storable = advice.feasibleDays >= target

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={`What ${tier.label} means for your household`}
        description={needs.basis}
      >
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-3">
          <Figure
            icon={<Droplets className="size-3.5" />}
            label="Water needed"
            value={formatVolume(water, profile.unitSystem, 0).text}
            detail={`${needs.totalWaterL} L per day`}
          />
          <Figure
            icon={<Utensils className="size-3.5" />}
            label="Food energy needed"
            value={`${round(kcal / 1000).toLocaleString()}k kcal`}
            detail={`${needs.kcal.toLocaleString()} kcal per day`}
          />
          <Figure
            icon={<Users className="size-3.5" />}
            label="Household"
            value={`${needs.peopleCount}${needs.petCount ? ` + ${needs.petCount}` : ''}`}
            detail={needs.petCount ? 'people and pets' : needs.peopleCount === 1 ? 'person' : 'people'}
          />
        </dl>

        {!storable && (
          <p className="mt-3 flex items-start gap-2 rounded-md border border-info/25 bg-info/5 p-3 text-[11px] leading-relaxed">
            <Droplets className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground">
                You cannot reach {tier.label} by storing water.{' '}
              </span>
              {Math.round(water).toLocaleString()} litres is about {Math.round(water)} kg sitting in
              your home. Realistically you can store around {Math.round(advice.feasibleDays)} days
              for a household this size. {advice.beyond}
            </span>
          </p>
        )}
      </Panel>

      <Panel title="Next: what you already have" description="This is where the app starts earning its keep.">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Add your supplies from the catalogue and the app will tell you how many days you can
          actually last, which resource runs out first, and what to fix in what order. You do not
          need to do it all at once — every item you add sharpens the picture.
        </p>
        <Button size="sm" className="mt-3" render={<Link href="/inventory" />}>
          <Home data-icon="inline-start" /> Go to inventory
        </Button>
      </Panel>
    </div>
  )
}

function Figure({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
}) {
  return (
    <div className="flex flex-col gap-1 bg-surface p-3">
      <dt className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span className="text-primary" aria-hidden="true">{icon}</span>
        {label}
      </dt>
      <dd className="font-mono text-lg font-semibold text-primary tabular">{value}</dd>
      <dd className="text-[10px] text-muted-foreground">{detail}</dd>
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
