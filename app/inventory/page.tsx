import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { InventoryManager } from '@/components/inventory/inventory-manager'

export const metadata: Metadata = { title: 'Emergency Inventory' }

export default function InventoryPage() {
  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4">
      <PageHeader
        eyebrow="Preparedness"
        title="Emergency Inventory"
        description="Every supply your household depends on, tracked against target with expiry and coverage."
      />
      <InventoryManager />
    </div>
  )
}
