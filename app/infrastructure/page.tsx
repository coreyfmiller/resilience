import type { Metadata } from 'next'
import { PageHeader, Panel, StatCard } from '@/components/riq/primitives'
import { InfraCard } from '@/components/command/infrastructure-grid'
import { DependencyMatrix } from '@/components/threats/dependency-matrix'
import { INFRASTRUCTURE } from '@/lib/data'

export const metadata: Metadata = { title: 'Infrastructure Status' }

export default function InfrastructurePage() {
  const count = (s: string) => INFRASTRUCTURE.filter((i) => i.severity === s).length
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Intelligence"
        title="Infrastructure Status"
        description="Live condition of the ten critical infrastructure sectors serving Atlantic Canada, with 7-day trend and interdependencies."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Sectors normal" value={count('normal')} accent="normal" footer="Operating within tolerance" />
        <StatCard label="Sectors elevated" value={count('elevated')} accent="elevated" footer="Minor degradation" />
        <StatCard label="Sectors high" value={count('high')} accent="high" footer="Service impact likely" />
        <StatCard label="Sectors critical" value={count('critical')} accent="critical" footer="No sector currently critical" />
      </div>
      <Panel title="Sector Monitor" description="Ten sectors · metric, risk and status narrative">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {INFRASTRUCTURE.map((s) => (
            <InfraCard key={s.id} sector={s} detailed />
          ))}
        </div>
      </Panel>
      <Panel title="Dependency Matrix" description="Rows depend on columns · cell colour reflects upstream sector risk">
        <DependencyMatrix />
      </Panel>
    </div>
  )
}
