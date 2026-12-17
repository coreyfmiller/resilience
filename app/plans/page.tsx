import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { PlanBoard } from '@/components/plans/plan-board'

export const metadata: Metadata = { title: 'Preparedness Plans' }

export default function PlansPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Preparedness Plans"
        description="Milestone-based plan to move the household from 72-hour baseline to 90-day resilience. Click a task's status ring to advance it."
      />
      <PlanBoard />
    </div>
  )
}
