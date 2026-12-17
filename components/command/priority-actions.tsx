import { ArrowRight } from 'lucide-react'
import { PRIORITY_ACTIONS } from '@/lib/data'
import { SEVERITY_BG, SEVERITY_TEXT } from '@/lib/severity'
import { SeverityBadge } from '@/components/riq/primitives'
import { cn } from '@/lib/utils'

export function PriorityActions({ limit }: { limit?: number }) {
  const actions = limit ? PRIORITY_ACTIONS.slice(0, limit) : PRIORITY_ACTIONS
  return (
    <ol className="flex flex-col gap-2">
      {actions.map((a, i) => (
        <li key={a.id} className="group flex gap-3 rounded-md border bg-surface p-3 transition-colors hover:border-muted-foreground/30">
          <span
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded-sm font-mono text-[10px] font-bold text-background tabular',
              SEVERITY_BG[a.severity],
            )}
            aria-label={`Priority ${i + 1}`}
          >
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xs font-semibold text-pretty">{a.title}</h3>
              <SeverityBadge severity={a.severity} />
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">{a.detail}</p>
            <div className="mt-0.5 flex items-center gap-3 font-mono text-[10px] tabular">
              <span className={SEVERITY_TEXT.normal}>{a.impact}</span>
              <span className="text-muted-foreground">Est. {a.cost}</span>
              <span className="ml-auto flex items-center gap-1 text-primary opacity-70 transition-opacity group-hover:opacity-100">
                Add to plan <ArrowRight className="size-3" aria-hidden="true" />
              </span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}
