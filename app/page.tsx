import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Panel, PageHeader, SeverityDot, Tag } from '@/components/riq/primitives'
import { SummaryCards } from '@/components/command/summary-cards'
import { InfrastructureGrid } from '@/components/command/infrastructure-grid'
import { ThreatFeed } from '@/components/command/threat-feed'
import { PriorityActions } from '@/components/command/priority-actions'
import { ThreatMap } from '@/components/map/threat-map'
import { EnduranceChart, PreparednessRadar } from '@/components/charts/preparedness-charts'
import { THREATS, INFRASTRUCTURE } from '@/lib/data'

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {children}
      <ArrowUpRight className="size-3" aria-hidden="true" />
    </Link>
  )
}

export default function CommandCentrePage() {
  const degraded = INFRASTRUCTURE.filter((i) => i.severity !== 'normal').length
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="SITREP · 16 Dec 2026 · 09:42 AST"
        title="Command Centre"
        description="Regional infrastructure threat picture for Atlantic Canada, fused with your household readiness profile."
      />

      <SummaryCards />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Regional Threat Map"
          description="Atlantic Canada · weather, outages and infrastructure alerts"
          className="xl:col-span-8"
          bodyClassName="p-0"
          actions={
            <>
              <Tag>
                <SeverityDot severity="high" pulse className="mr-1.5" /> 13 active overlays
              </Tag>
              <PanelLink href="/risk-map">Full map</PanelLink>
            </>
          }
        >
          <ThreatMap className="h-[420px] md:h-[520px]" />
        </Panel>

        <Panel
          title="Threat Intelligence Feed"
          description="Fused from government, utility, OSINT and sensor sources"
          className="xl:col-span-4"
          bodyClassName="p-1.5 xl:max-h-[520px] xl:overflow-y-auto"
          actions={<PanelLink href="/threats">All</PanelLink>}
        >
          <ThreatFeed threats={THREATS.slice(0, 8)} />
        </Panel>
      </div>

      <Panel
        title="Infrastructure Status"
        description={`${degraded} of ${INFRASTRUCTURE.length} sectors degraded · 7-day trend`}
        actions={<PanelLink href="/infrastructure">Details</PanelLink>}
      >
        <InfrastructureGrid />
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <Panel
          title="Household Preparedness"
          description="Current score vs. 30-day target profile"
          className="xl:col-span-4"
          actions={<PanelLink href="/household">Overview</PanelLink>}
        >
          <PreparednessRadar height={280} />
          <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-primary" aria-hidden="true" /> Current
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0 w-3 border-t border-dashed border-info" aria-hidden="true" /> Target
            </span>
          </div>
        </Panel>

        <Panel
          title="Resource Endurance"
          description="Estimated days each resource lasts · 4 members"
          className="xl:col-span-4"
          actions={<PanelLink href="/simulator">Simulate</PanelLink>}
        >
          <EnduranceChart height={300} target={7} />
        </Panel>

        <Panel
          title="Priority Actions"
          description="Highest-impact improvements for the current threat picture"
          className="lg:col-span-2 xl:col-span-4"
          actions={<PanelLink href="/plans">Plan</PanelLink>}
        >
          <PriorityActions limit={4} />
        </Panel>
      </div>
    </div>
  )
}
