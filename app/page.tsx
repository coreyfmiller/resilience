import { PageHeader } from '@/components/riq/primitives'
import { HouseholdDashboard } from '@/components/household/household-dashboard'

export default function OverviewPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Household Overview"
        description="How long your household can sustain itself against the selected target, and what is holding it back."
      />
      <HouseholdDashboard />
    </div>
  )
}
