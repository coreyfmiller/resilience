import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { HouseholdSettings } from '@/components/settings/household-settings'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Your household, your home, and what happens to your data."
      />
      <HouseholdSettings />
    </div>
  )
}
