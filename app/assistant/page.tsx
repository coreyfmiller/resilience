import type { Metadata } from 'next'
import { PageHeader } from '@/components/riq/primitives'
import { AssistantChat } from '@/components/assistant/assistant-chat'

export const metadata: Metadata = { title: 'AI Assistant' }

export default function AssistantPage() {
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-4">
      <PageHeader
        eyebrow="Resources"
        title="AI Assistant"
        description="Ask questions grounded in live regional intelligence and your household profile."
      />
      <AssistantChat />
    </div>
  )
}
