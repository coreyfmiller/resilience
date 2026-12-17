import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { Assessment } from '@/components/household/assessment'

export const metadata: Metadata = { title: 'Preparedness Assessment' }

export default function AssessmentPage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Preparedness Assessment"
        description="A structured self-assessment across eight resilience categories. Scores feed your household profile and recommendations."
      />
      <Assessment />
    </div>
  )
}
