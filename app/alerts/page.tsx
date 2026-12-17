import type { Metadata } from 'next'
import { BellRing } from 'lucide-react'
import { PageHeader, Panel, SeverityBadge, Tag } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { ALERTS } from '@/lib/data'
import { SEVERITY_BG } from '@/lib/severity'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Alerts' }

export default function AlertsPage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4">
      <PageHeader
        eyebrow="Resources"
        title="Alerts"
        description="Official warnings and advisories affecting your household location (Halifax, NS) and saved regions."
        actions={
          <Button size="sm" variant="outline">
            <BellRing data-icon="inline-start" /> Notification rules
          </Button>
        }
      />
      <Panel title="Active alerts" description={`${ALERTS.length} active · sorted by issue time`} bodyClassName="p-0">
        <ul className="divide-y divide-border/60">
          {ALERTS.map((a) => (
            <li key={a.id} className="relative flex flex-col gap-2 py-4 pr-4 pl-5 transition-colors hover:bg-accent/30">
              <span className={cn('absolute top-4 bottom-4 left-0 w-0.5 rounded-full', SEVERITY_BG[a.severity])} aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={a.severity} />
                <Tag>{a.region}</Tag>
                <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular">{a.time}</span>
              </div>
              <h2 className="text-sm font-semibold text-pretty">{a.title}</h2>
              <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">{a.detail}</p>
              <p className="text-[11px] text-muted-foreground">Issued by {a.issuer}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
