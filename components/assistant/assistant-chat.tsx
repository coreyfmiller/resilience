'use client'

import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowUp, Bot, User } from 'lucide-react'
import { DemoBadge, Panel } from '@/components/riq/primitives'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

type Msg = { role: 'user' | 'assistant'; text: string }

const SUGGESTIONS = [
  'What should I do before Tuesday’s storm?',
  'How long can we last without power?',
  'Is the NS Power SMS about outages real?',
  'What are our biggest gaps for a 30-day target?',
]

const CANNED: Record<string, string> = {
  storm:
    'Before 18:00 Tuesday: (1) fill 60 L of additional water — you’re at 5 days, the limiting resource; (2) load-test the generator and top up to 40 L stabilised fuel; (3) charge the power station and phones; (4) move the car off the street ahead of plowing. Your wood stove gives you ~18 days of heat, so heating is not the constraint.',
  power:
    'With the grid down, your household endurance is ~6 days on power and 5 on water (municipal pressure may drop). Generator runtime is ~19 h on current fuel. Adding 40 L of gasoline and a second battery would extend essential loads to ~9 days.',
  sms:
    'Treat it as suspicious. NS Power does not send outage-credit links by SMS. This matches active campaign THR-2041 (voice-clone and SMS phishing, 87% confidence). Don’t click — check outages directly at nspower.ca.',
  gaps:
    'Against 30 days: sanitation (4 d), water (5 d), power (6 d), comms (9 d) and fuel (11 d) all fall short. The cheapest high-impact fixes are water storage ($85, +9 d) and a sanitation kit ($60, +10 d).',
}

function reply(q: string) {
  const s = q.toLowerCase()
  if (s.includes('storm') || s.includes('tuesday')) return CANNED.storm
  if (s.includes('power') && !s.includes('sms')) return CANNED.power
  if (s.includes('sms') || s.includes('real') || s.includes('scam')) return CANNED.sms
  return CANNED.gaps
}

export function AssistantChat() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: 'I monitor regional threats and your household data. Ask me what to prioritise, how long you can last, or whether an alert is genuine.' },
  ])
  const [input, setInput] = useState('')

  function send(text: string) {
    const t = text.trim()
    if (!t) return
    setMessages((m) => [...m, { role: 'user', text: t }, { role: 'assistant', text: reply(t) }])
    setInput('')
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    send(input)
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return
      e.preventDefault()
      send(input)
    }
  }

  return (
    <Panel title="Resilience Assistant" actions={<DemoBadge />} bodyClassName="flex flex-col p-0">
      <ol className="flex min-h-[420px] flex-col gap-4 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
            <span
              className={cn('flex size-7 shrink-0 items-center justify-center rounded-md border', m.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-surface text-muted-foreground')}
              aria-hidden="true"
            >
              {m.role === 'assistant' ? <Bot className="size-3.5" /> : <User className="size-3.5" />}
            </span>
            <p
              className={cn(
                'max-w-[75ch] rounded-md px-3 py-2 text-sm leading-relaxed',
                m.role === 'assistant' ? 'border bg-surface' : 'bg-primary text-primary-foreground',
              )}
            >
              <span className="sr-only">{m.role === 'assistant' ? 'Assistant: ' : 'You: '}</span>
              {m.text}
            </p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-1.5 border-t px-4 pt-3">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => send(s)}
            className="h-7 rounded-md border bg-surface px-2.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {s}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="flex items-end gap-2 p-4">
        <label htmlFor="assistant-input" className="sr-only">Message the assistant</label>
        <Textarea
          id="assistant-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          placeholder="Ask about threats, supplies or your plan…"
          className="min-h-0 resize-none text-sm"
        />
        <Button type="submit" size="icon" aria-label="Send message" disabled={!input.trim()}>
          <ArrowUp />
        </Button>
      </form>
    </Panel>
  )
}
