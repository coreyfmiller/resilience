import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { HouseholdDashboard } from '@/components/household/household-dashboard'

export const metadata: Metadata = { title: 'Household Overview' }

export default function HouseholdPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Household Overview"
        description="Your household's resilience against the selected self-sufficiency target, with the gaps that matter most."
      />
      <HouseholdDashboard />
    </div>
  )
}
