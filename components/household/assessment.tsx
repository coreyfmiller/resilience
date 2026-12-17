'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { PREPAREDNESS_RADAR } from '@/lib/data'
import { Meter, Panel } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const QUESTIONS: Record<string, { q: string; options: string[]; answer: number }[]> = {
  Water: [
    { q: 'How much potable water is stored per person?', options: ['None', '< 4 L/day for 3 days', '4 L/day for 7 days', '4 L/day for 30+ days'], answer: 1 },
    { q: 'Do you have a means of purifying water?', options: ['No', 'Tablets only', 'Filter + tablets', 'Filter, tablets & boiling capability'], answer: 2 },
    { q: 'Is stored water rotated on a schedule?', options: ['Never', 'Occasionally', 'Annually', 'Every 6 months with log'], answer: 1 },
  ],
  Food: [
    { q: 'How many days of shelf-stable food do you hold?', options: ['< 3', '3–7', '7–30', '30+'], answer: 2 },
    { q: 'Can you cook without grid power?', options: ['No', 'Barbecue only', 'Camp stove + fuel', 'Multiple fuel sources'], answer: 2 },
  ],
  Electricity: [
    { q: 'What backup power do you have?', options: ['None', 'Power banks', 'Generator or battery', 'Generator + battery + solar'], answer: 2 },
    { q: 'When was backup power last tested under load?', options: ['Never', '> 6 months', '1–6 months', '< 30 days'], answer: 1 },
  ],
  Sanitation: [
    { q: 'Do you have an emergency toilet solution?', options: ['No', 'Improvised', 'Bucket kit, partial', 'Complete kit + 30 days bags'], answer: 0 },
    { q: 'Hygiene and disinfectant reserves?', options: ['None', '< 7 days', '7–30 days', '30+ days'], answer: 1 },
  ],
}

export function Assessment() {
  const areas = Object.keys(QUESTIONS)
  const [area, setArea] = useState(areas[0])
  const [answers, setAnswers] = useState<Record<string, number>>(() =>
    Object.fromEntries(areas.flatMap((a) => QUESTIONS[a].map((q, i) => [`${a}-${i}`, q.answer]))),
  )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Panel title="Categories" className="lg:col-span-3" bodyClassName="p-1.5">
        <ul className="flex flex-col gap-0.5">
          {PREPAREDNESS_RADAR.map((r) => {
            const available = !!QUESTIONS[r.area]
            const active = area === r.area
            return (
              <li key={r.area}>
                <button
                  type="button"
                  disabled={!available}
                  onClick={() => setArea(r.area)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex w-full flex-col gap-1.5 rounded-md px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50',
                    active ? 'bg-accent' : 'hover:bg-accent/50',
                  )}
                >
                  <span className="flex items-center justify-between text-xs font-medium">
                    {r.area}
                    <span className="font-mono text-[11px] text-muted-foreground tabular">{r.score}</span>
                  </span>
                  <Meter value={r.score} severity={r.score < 55 ? 'high' : r.score < 70 ? 'elevated' : 'normal'} />
                </button>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel
        title={`${area} assessment`}
        description={`${QUESTIONS[area].length} questions · answers update your score`}
        className="lg:col-span-9"
      >
        <ol className="flex flex-col gap-5">
          {QUESTIONS[area].map((q, i) => {
            const key = `${area}-${i}`
            return (
              <li key={key} className="flex flex-col gap-2.5">
                <p className="text-sm font-medium">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">Q{i + 1}</span>
                  {q.q}
                </p>
                <div role="radiogroup" aria-label={q.q} className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {q.options.map((o, oi) => {
                    const sel = answers[key] === oi
                    return (
                      <button
                        key={o}
                        type="button"
                        role="radio"
                        aria-checked={sel}
                        onClick={() => setAnswers((s) => ({ ...s, [key]: oi }))}
                        className={cn(
                          'flex items-start gap-2 rounded-md border p-2.5 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          sel ? 'border-primary/60 bg-primary/10' : 'bg-surface hover:border-muted-foreground/30',
                        )}
                      >
                        <span
                          className={cn('mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border', sel ? 'border-primary bg-primary' : '')}
                          aria-hidden="true"
                        >
                          {sel && <Check className="size-2.5 text-primary-foreground" />}
                        </span>
                        {o}
                      </button>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ol>
        <div className="mt-6 flex justify-end gap-2 border-t pt-4">
          <Button size="sm" variant="outline">Save draft</Button>
          <Button size="sm">Recalculate score</Button>
        </div>
      </Panel>
    </div>
  )
}
