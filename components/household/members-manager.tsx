'use client'

import { useMemo, useState } from 'react'
import { Droplets, HeartPulse, Pencil, Pill, Plug, Plus, Trash2, Users, Utensils } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Meter, Panel, Segmented, SeverityBadge, StatCard, Tag } from '@/components/riq/primitives'
import { MemberFormDialog } from '@/components/household/member-form-dialog'
import { useMembers } from '@/components/household/members-store'
import { PREPAREDNESS_TARGETS } from '@/lib/data'
import {
  MOBILITY_LABEL,
  ROLE_LABEL,
  dailyNeeds,
  describeComposition,
  memberFlags,
  type Member,
} from '@/lib/members'
import { SEVERITY_BG, type Severity } from '@/lib/severity'
import { cn } from '@/lib/utils'

type TargetValue = (typeof PREPAREDNESS_TARGETS)[number]['value']
const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, elevated: 2, normal: 3 } as Record<Severity, number>

export function MembersManager() {
  const { members, saveMember, removeMember } = useMembers()
  const [target, setTarget] = useState<TargetValue>('30d')
  const [editing, setEditing] = useState<Member | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const targetDays = PREPAREDNESS_TARGETS.find((t) => t.value === target)!.days

  const totals = useMemo(
    () =>
      members.reduce(
        (acc, m) => {
          const n = dailyNeeds(m)
          return { waterL: acc.waterL + n.waterL, kcal: acc.kcal + n.kcal }
        },
        { waterL: 0, kcal: 0 },
      ),
    [members],
  )

  const flags = useMemo(
    () =>
      members
        .flatMap((m) => memberFlags(m, targetDays))
        .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9)),
    [members, targetDays],
  )
  const urgent = flags.filter((f) => f.severity === 'critical' || f.severity === 'high').length
  const medCount = members.reduce((n, m) => n + m.medications.length, 0)

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }
  const openEdit = (m: Member) => {
    setEditing(m)
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-md border bg-card p-3 md:flex-row md:items-center md:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5 text-primary" aria-hidden="true" />
          <span className="font-semibold text-foreground">{members.length} members</span>
          {members.length > 0 && <span>· {describeComposition(members)}</span>}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Planning horizon"
            value={target}
            onChange={setTarget}
            options={PREPAREDNESS_TARGETS.map((t) => ({
              value: t.value,
              label: t.label.replace(' hours', 'h').replace(' days', 'd'),
            }))}
          />
          <Button size="sm" onClick={openNew}>
            <Plus aria-hidden="true" /> Add member
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Water needed"
          value={(totals.waterL * targetDays).toLocaleString()}
          unit="L"
          accent="info"
          icon={<Droplets className="size-4" aria-hidden="true" />}
          footer={<span>{totals.waterL} L/day for {targetDays} days</span>}
        />
        <StatCard
          label="Food needed"
          value={Math.round((totals.kcal * targetDays) / 1000).toLocaleString()}
          unit="k kcal"
          accent="primary"
          icon={<Utensils className="size-4" aria-hidden="true" />}
          footer={<span>{totals.kcal.toLocaleString()} kcal/day, excl. pet food</span>}
        />
        <StatCard
          label="Medications tracked"
          value={medCount}
          icon={<Pill className="size-4" aria-hidden="true" />}
          footer={<span>across {members.filter((m) => m.medications.length).length} members</span>}
        />
        <StatCard
          label="Urgent needs"
          value={urgent}
          accent={urgent ? 'critical' : 'normal'}
          icon={<HeartPulse className="size-4" aria-hidden="true" />}
          footer={<span>for a {targetDays}-day target</span>}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Panel title="Family members" description="People and pets your plan must support" bodyClassName="p-0">
          {members.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-10 text-center">
              <p className="text-sm text-muted-foreground">No members yet. Add everyone who lives in the home.</p>
              <Button size="sm" onClick={openNew}>
                <Plus aria-hidden="true" /> Add first member
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {members.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  targetDays={targetDays}
                  onEdit={() => openEdit(m)}
                  onRemove={() => removeMember(m.id)}
                />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Needs register" description={`What the plan must cover for ${targetDays} days`} bodyClassName="p-0">
          {flags.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No special needs recorded.</p>
          ) : (
            <ul className="divide-y">
              {flags.map((f, i) => (
                <li key={`${f.memberId}-${i}`} className="flex items-start gap-3 px-4 py-2.5">
                  <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', SEVERITY_BG[f.severity])} aria-hidden="true" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-xs font-semibold">{f.memberName}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{f.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <MemberFormDialog open={dialogOpen} onOpenChange={setDialogOpen} member={editing} onSave={saveMember} />
    </div>
  )
}

function MemberRow({
  member: m,
  targetDays,
  onEdit,
  onRemove,
}: {
  member: Member
  targetDays: number
  onEdit: () => void
  onRemove: () => void
}) {
  const needs = dailyNeeds(m)
  const initials = m.name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <li className="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-surface font-mono text-xs font-semibold text-primary"
          aria-hidden="true"
        >
          {initials}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{m.name}</p>
            <Tag>
              {ROLE_LABEL[m.role]} · {m.age}
              {m.role === 'pet' ? ' yrs' : ''}
            </Tag>
            {m.mobility !== 'independent' && (
              <SeverityBadge severity={m.mobility === 'dependent' ? 'high' : 'elevated'} label={MOBILITY_LABEL[m.mobility]} />
            )}
            {m.powerDependent && (
              <span className="inline-flex items-center gap-1 text-[11px] text-high">
                <Plug className="size-3" aria-hidden="true" /> {m.powerDependent}
              </span>
            )}
          </div>

          {(m.conditions.length > 0 || m.dietary.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {m.conditions.map((c) => (
                <Tag key={`c-${c}`} className="border-critical/30 bg-critical/10 text-critical">
                  {c}
                </Tag>
              ))}
              {m.dietary.map((d) => (
                <Tag key={`d-${d}`}>{d}</Tag>
              ))}
            </div>
          )}

          {m.medications.length > 0 && (
            <ul className="flex flex-col gap-1.5" aria-label={`${m.name} medications`}>
              {m.medications.map((med) => {
                const severity: Severity =
                  med.supplyDays >= targetDays ? 'normal' : med.supplyDays < 7 ? 'critical' : 'high'
                return (
                  <li key={med.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[180px_1fr_auto]">
                    <span className="flex items-center gap-1.5 truncate text-xs">
                      <Pill className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                      {med.name}
                      {med.refrigerated && <span className="text-[10px] text-info">· cold</span>}
                    </span>
                    <Meter value={med.supplyDays} max={targetDays} severity={severity} className="col-span-2 sm:order-none sm:col-span-1" />
                    <span className="row-start-1 font-mono text-[11px] text-muted-foreground tabular sm:row-start-auto">
                      {med.supplyDays}/{targetDays}d
                    </span>
                  </li>
                )
              })}
            </ul>
          )}

          {m.notes && <p className="text-xs leading-relaxed text-muted-foreground">{m.notes}</p>}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
        <dl className="flex gap-4 font-mono text-[11px] tabular">
          <div className="flex flex-col md:items-end">
            <dt className="text-muted-foreground">Water</dt>
            <dd>{needs.waterL} L/d</dd>
          </div>
          <div className="flex flex-col md:items-end">
            <dt className="text-muted-foreground">Food</dt>
            <dd>{needs.kcal ? `${needs.kcal} kcal` : 'Pet food'}</dd>
          </div>
        </dl>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label={`Edit ${m.name}`} onClick={onEdit}>
            <Pencil aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Remove ${m.name}`} onClick={onRemove}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  )
}
