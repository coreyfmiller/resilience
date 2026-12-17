'use client'

import { useState } from 'react'
import { Check, Circle, CircleDot } from 'lucide-react'
import { PLAN_MILESTONES, PLAN_TASKS, type PlanStatus, type PlanTask } from '@/lib/data'
import { Meter, Panel, SeverityBadge, StatCard, Tag } from '@/components/riq/primitives'
import { cn } from '@/lib/utils'

const COLUMNS: { status: PlanStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in-progress', label: 'In progress' },
  { status: 'done', label: 'Done' },
]

const NEXT: Record<PlanStatus, PlanStatus> = { todo: 'in-progress', 'in-progress': 'done', done: 'todo' }

export function PlanBoard() {
  const [tasks, setTasks] = useState<PlanTask[]>(PLAN_TASKS)
  const advance = (id: string) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, status: NEXT[t.status] } : t)))

  const done = tasks.filter((t) => t.status === 'done').length
  const remainingCost = tasks.filter((t) => t.status !== 'done').reduce((a, t) => a + t.cost, 0)
  const critical = tasks.filter((t) => t.status !== 'done' && (t.priority === 'critical' || t.priority === 'high')).length

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Tasks complete" value={done} unit={`/ ${tasks.length}`} accent="primary" footer={<Meter value={done} max={tasks.length} />} />
        <StatCard label="High-priority open" value={critical} accent="high" footer="Critical + high" />
        <StatCard label="Remaining budget" value={`$${remainingCost.toLocaleString()}`} accent="info" footer="Open tasks only" />
        <StatCard label="Next milestone" value="7-day" accent="elevated" footer="Due Dec 22 · 74%" />
      </div>

      <Panel title="Milestones" description="Self-sufficiency targets">
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {PLAN_MILESTONES.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-md border bg-surface p-3">
              <div className="flex items-center justify-between gap-2">
                <Tag>{m.target}</Tag>
                <span className="text-[11px] text-muted-foreground">{m.due}</span>
              </div>
              <p className="text-xs font-semibold">{m.name}</p>
              <div className="flex items-center gap-2">
                <Meter value={m.progress} severity={m.progress === 100 ? 'normal' : undefined} />
                <span className="font-mono text-[11px] tabular">{m.progress}%</span>
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = tasks.filter((t) => t.status === col.status)
          return (
            <Panel key={col.status} title={col.label} actions={<span className="font-mono text-xs text-muted-foreground">{list.length}</span>} bodyClassName="p-2">
              <ul className="flex flex-col gap-2">
                {list.map((t) => {
                  const Icon = t.status === 'done' ? Check : t.status === 'in-progress' ? CircleDot : Circle
                  return (
                    <li key={t.id} className="flex gap-2.5 rounded-md border bg-surface p-2.5">
                      <button
                        type="button"
                        onClick={() => advance(t.id)}
                        aria-label={`Move "${t.title}" to ${NEXT[t.status]}`}
                        className={cn(
                          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          t.status === 'done' ? 'border-normal bg-normal/15 text-normal' : t.status === 'in-progress' ? 'border-info text-info' : 'text-muted-foreground hover:border-primary hover:text-primary',
                        )}
                      >
                        <Icon className="size-3" aria-hidden="true" />
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <p className={cn('text-xs font-medium text-pretty', t.status === 'done' && 'text-muted-foreground line-through')}>{t.title}</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SeverityBadge severity={t.priority} />
                          <Tag>{t.area}</Tag>
                        </div>
                        <p className="font-mono text-[10px] text-muted-foreground tabular">
                          {t.id} · {t.owner} · due {t.due} · ${t.cost}
                        </p>
                      </div>
                    </li>
                  )
                })}
                {list.length === 0 && <li className="py-6 text-center text-xs text-muted-foreground">Nothing here.</li>}
              </ul>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
