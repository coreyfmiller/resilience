import type { Metadata } from 'next'
import { Meter, PageHeader, Panel, SeverityBadge } from '@/components/riq/primitives'
import { ThreatMap } from '@/components/map/threat-map'
import { REGION_RISK } from '@/lib/data'

export const metadata: Metadata = { title: 'Regional Risk Map' }

export default function RiskMapPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Intelligence"
        title="Regional Risk Map"
        description="Composite geographic risk across Nova Scotia, New Brunswick, Prince Edward Island and Newfoundland & Labrador."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel title="Geospatial Overlay" className="xl:col-span-8" bodyClassName="p-0">
          <ThreatMap className="h-[480px] md:h-[640px]" />
        </Panel>
        <Panel title="Regional Risk Index" description="Composite 0–100 · higher is worse" className="xl:col-span-4" bodyClassName="p-0">
          <ul className="divide-y divide-border/60">
            {REGION_RISK.map((r) => (
              <li key={r.region} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-accent/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{r.region}</p>
                    <p className="text-[11px] text-muted-foreground">{r.drivers}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-muted-foreground">{r.province}</span>
                    <SeverityBadge severity={r.severity} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Meter value={r.score} severity={r.severity} />
                  <span className="w-6 text-right font-mono text-[11px] tabular">{r.score}</span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
