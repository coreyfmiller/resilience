import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { Calculators } from '@/components/calculators/calculators'

export const metadata: Metadata = { title: 'Calculators' }

export default function CalculatorsPage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Calculators"
        description="Size water, food, fuel and heating reserves for your household. Estimates only — adjust for medical needs and climate."
      />
      <Calculators />
    </div>
  )
}
