import { Bot, CloudSnow, Cpu, Droplets, Fuel, HeartPulse, RadioTower, ShoppingCart, Zap } from 'lucide-react'
import type { Threat, ThreatCategory } from '@/lib/data'
import { SEVERITY_BG, SEVERITY_TEXT } from '@/lib/severity'
import { SeverityBadge, Tag } from '@/components/riq/primitives'
import { cn } from '@/lib/utils'

export const CATEGORY_ICON: Record<ThreatCategory, typeof Zap> = {
  'Severe Weather': CloudSnow,
  Electrical: Zap,
  Cyber: Cpu,
  'Food Supply': ShoppingCart,
  'Fuel Supply': Fuel,
  Telecom: RadioTower,
  Water: Droplets,
  Health: HeartPulse,
}

export function ThreatFeedItem({ threat, onSelect }: { threat: Threat; onSelect?: (t: Threat) => void }) {
  const Icon = CATEGORY_ICON[threat.category]
  const content = (
    <>
      <span className={cn('absolute top-3 bottom-3 left-0 w-0.5 rounded-full', SEVERITY_BG[threat.severity])} aria-hidden="true" />
      <div className="flex items-start gap-2.5">
        <span className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border bg-surface', SEVERITY_TEXT[threat.severity])}>
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-xs leading-snug font-medium text-pretty">{threat.title}</h3>
            <time className="shrink-0 font-mono text-[10px] text-muted-foreground tabular">{threat.time}</time>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <SeverityBadge severity={threat.severity} />
            <Tag>{threat.region}</Tag>
            {threat.aiRelated && (
              <Tag className="border-info/30 bg-info/10 text-info">
                <Bot className="mr-1 size-3" aria-hidden="true" />
                AI-enabled
              </Tag>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <span className="truncate">Src: {threat.source}</span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono tabular">
              <span className="sr-only">Confidence</span>
              <span className="relative h-1 w-10 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="absolute inset-y-0 left-0 bg-info" style={{ width: `${threat.confidence}%` }} />
              </span>
              {threat.confidence}% conf.
            </span>
          </div>
        </div>
      </div>
    </>
  )

  const cls = 'relative block w-full rounded-md py-3 pr-2 pl-3 text-left transition-colors hover:bg-accent/50'
  if (onSelect) {
    return (
      <button type="button" className={cn(cls, 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none')} onClick={() => onSelect(threat)}>
        {content}
      </button>
    )
  }
  return <article className={cls}>{content}</article>
}

export function ThreatFeed({ threats }: { threats: Threat[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border/60">
      {threats.map((t) => (
        <li key={t.id}>
          <ThreatFeedItem threat={t} />
        </li>
      ))}
    </ul>
  )
}
