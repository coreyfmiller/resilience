import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { ThreatsDashboard } from '@/components/threats/threats-dashboard'

export const metadata: Metadata = { title: 'Threat Intelligence' }

export default function ThreatsPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Intelligence"
        title="Threat Intelligence"
        description="Fused incident register across weather, infrastructure, supply chain and AI-enabled cyber threats. Select any incident to open its assessment."
      />
      <ThreatsDashboard />
    </div>
  )
}
