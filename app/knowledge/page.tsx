import type { Metadata } from 'next'
import { BookOpen, Clock } from 'lucide-react'
import { PageHeader, Tag } from '@/components/riq/primitives'
import { KNOWLEDGE } from '@/lib/data'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Knowledge Centre' }

const LEVEL_CLS: Record<string, string> = {
  Essential: 'border-primary/30 bg-primary/10 text-primary',
  Intermediate: 'border-info/30 bg-info/10 text-info',
  Advanced: 'border-elevated/30 bg-elevated/10 text-elevated',
}

export default function KnowledgePage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <PageHeader
        eyebrow="Resources"
        title="Knowledge Centre"
        description="Practical, evidence-based guidance curated for Atlantic Canadian households. Reviewed against Public Safety Canada and provincial EMO guidance."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {KNOWLEDGE.map((k) => (
          <article
            key={k.id}
            className="group flex flex-col gap-3 rounded-md border bg-card p-4 transition-colors hover:border-muted-foreground/30"
          >
            <div className="flex items-center justify-between gap-2">
              <Tag>{k.category}</Tag>
              <Tag className={cn(LEVEL_CLS[k.level])}>{k.level}</Tag>
            </div>
            <h2 className="text-sm leading-snug font-semibold text-pretty group-hover:text-primary">{k.title}</h2>
            <div className="mt-auto flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="size-3" aria-hidden="true" /> {k.minutes} min read
              </span>
              <span className="flex items-center gap-1">
                <BookOpen className="size-3" aria-hidden="true" /> Guide
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
