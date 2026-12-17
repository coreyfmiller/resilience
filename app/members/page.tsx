import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { MembersManager } from '@/components/household/members-manager'

export const metadata: Metadata = { title: 'Family Members' }

export default function MembersPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Family Members"
        description="Record everyone in your household, including pets, along with their medical, dietary, mobility and equipment needs."
      />
      <MembersManager />
    </div>
  )
}
