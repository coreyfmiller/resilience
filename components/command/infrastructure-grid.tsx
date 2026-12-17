import { INFRASTRUCTURE, type InfraSector } from '@/lib/data'
import { SEVERITY_HEX, SEVERITY_TEXT } from '@/lib/severity'
import { SeverityBadge } from '@/components/riq/primitives'
import { Sparkline } from '@/components/charts/preparedness-charts'
import { cn } from '@/lib/utils'

export function InfraCard({ sector, detailed = false }: { sector: InfraSector; detailed?: boolean }) {
  const Icon = sector.icon
  return (
    <article className="group flex min-w-0 flex-col gap-2.5 rounded-md border bg-surface p-3 transition-colors hover:border-muted-foreground/30 hover:bg-accent/40">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-md border bg-card', SEVERITY_TEXT[sector.severity])}>
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
          <h3 className="truncate text-xs font-semibold">{sector.name}</h3>
        </div>
        <SeverityBadge severity={sector.severity} />
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-mono text-base font-semibold tabular">{sector.metric}</span>
          <span className="text-[10px] tracking-wide text-muted-foreground uppercase">{sector.metricLabel}</span>
        </div>
        <Sparkline data={sector.trend} color={SEVERITY_HEX[sector.severity]} className="h-6 w-20" />
      </div>
      <p className={cn('text-[11px] leading-relaxed text-muted-foreground', !detailed && 'line-clamp-2')}>{sector.status}</p>
    </article>
  )
}

export function InfrastructureGrid() {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {INFRASTRUCTURE.map((s) => (
        <InfraCard key={s.id} sector={s} />
      ))}
    </div>
  )
}
