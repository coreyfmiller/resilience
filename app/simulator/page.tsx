import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { ScenarioSimulator } from '@/components/simulator/scenario-simulator'

export const metadata: Metadata = { title: 'Scenario Simulator' }

export default function SimulatorPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Scenario Simulator"
        description="Model how your household holds up against nine disruption scenarios. Adjust duration, season and household size."
      />
      <ScenarioSimulator />
    </div>
  )
}
