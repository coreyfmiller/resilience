'use client'

import { useMemo, useState } from 'react'
import { Bot, ExternalLink, Search, ShieldAlert } from 'lucide-react'
import { THREATS, THREAT_CATEGORIES, INFRASTRUCTURE, type Threat, type ThreatCategory } from '@/lib/data'
import { SEVERITY_BG, SEVERITY_RANK, SEVERITY_TEXT, type Severity } from '@/lib/severity'
import { Panel, Segmented, SeverityBadge, Tag } from '@/components/riq/primitives'
import { CATEGORY_ICON } from '@/components/command/threat-feed'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { IncidentTimeline } from './threat-charts'
import { DependencyMatrix } from './dependency-matrix'

type Province = 'all' | Threat['province']

export function ThreatsDashboard() {
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<ThreatCategory[]>([])
  const [province, setProvince] = useState<Province>('all')
  const [selected, setSelected] = useState<Threat | null>(null)

  const counts = useMemo(() => {
    const c: Record<Severity, number> = { normal: 0, elevated: 0, high: 0, critical: 0 }
    THREATS.forEach((t) => c[t.severity]++)
    return c
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return THREATS.filter(
      (t) =>
        (categories.length === 0 || categories.includes(t.category)) &&
        (province === 'all' || t.province === province) &&
        (!q || [t.title, t.region, t.source, t.id, t.category].some((f) => f.toLowerCase().includes(q))),
    ).sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
  }, [query, categories, province])

  const aiThreats = THREATS.filter((t) => t.aiRelated)

  function toggleCategory(c: ThreatCategory) {
    setCategories((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]))
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Severity summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(['critical', 'high', 'elevated', 'normal'] as Severity[]).map((s) => (
          <div key={s} className="relative flex items-center justify-between overflow-hidden rounded-md border bg-card p-4">
            <span className={cn('absolute inset-y-0 left-0 w-0.5', SEVERITY_BG[s])} aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="text-xs text-muted-foreground capitalize">{s} incidents</p>
              <p className={cn('text-2xl font-semibold tabular', SEVERITY_TEXT[s])}>{counts[s]}</p>
            </div>
            <p className="font-mono text-[10px] text-muted-foreground">last 24h</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel title="Incident Timeline" description="Daily incident volume by category · 14 days" className="xl:col-span-7">
          <IncidentTimeline />
        </Panel>
        <Panel
          title="AI-Enabled Threat Monitoring"
          description="Synthetic media, automated recon and LLM-assisted intrusion"
          className="xl:col-span-5"
          actions={<Tag className="border-critical/30 bg-critical/10 text-critical">{aiThreats.length} active</Tag>}
        >
          <div className="mb-3 grid grid-cols-3 gap-2">
            {[
              { k: 'Deepfake reports', v: '27', d: '+12 wk' },
              { k: 'Voice-clone attempts', v: '4', d: '+3 wk' },
              { k: 'Auto-recon probes', v: '340', d: '+188 wk' },
            ].map((m) => (
              <div key={m.k} className="rounded-md border bg-surface p-2.5">
                <p className="truncate text-[10px] text-muted-foreground">{m.k}</p>
                <p className="font-mono text-lg font-semibold tabular">{m.v}</p>
                <p className="font-mono text-[10px] text-critical">{m.d}</p>
              </div>
            ))}
          </div>
          <ul className="flex flex-col gap-1.5">
            {aiThreats.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setSelected(t)}
                  className="flex w-full items-center gap-2.5 rounded-md border bg-surface px-2.5 py-2 text-left transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Bot className="size-3.5 shrink-0 text-info" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-xs">{t.title}</span>
                  <SeverityBadge severity={t.severity} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Intelligence Register"
        description={`${filtered.length} of ${THREATS.length} incidents`}
        bodyClassName="p-0"
      >
        <div className="flex flex-col gap-3 border-b p-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative md:w-72">
              <label htmlFor="threat-search" className="sr-only">
                Search incidents
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="threat-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, region, source, ID…"
                className="h-8 w-full rounded-md border bg-surface pr-3 pl-8 text-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
            </div>
            <Segmented
              label="Province filter"
              value={province}
              onChange={setProvince}
              options={[
                { value: 'all', label: 'All' },
                { value: 'NS', label: 'NS' },
                { value: 'NB', label: 'NB' },
                { value: 'PE', label: 'PE' },
                { value: 'NL', label: 'NL' },
              ]}
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Threat category filters">
            {THREAT_CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICON[c]
              const on = categories.includes(c)
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleCategory(c)}
                  className={cn(
                    'flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    on ? 'border-primary/50 bg-primary/10 text-primary' : 'bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {c}
                </button>
              )
            })}
            {categories.length > 0 && (
              <button type="button" onClick={() => setCategories([])} className="h-7 px-2 text-[11px] text-muted-foreground underline-offset-2 hover:underline">
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-xs">
            <thead>
              <tr className="border-b bg-surface text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                <th scope="col" className="px-3 py-2 font-medium">ID</th>
                <th scope="col" className="px-3 py-2 font-medium">Incident</th>
                <th scope="col" className="px-3 py-2 font-medium">Severity</th>
                <th scope="col" className="px-3 py-2 font-medium">Region</th>
                <th scope="col" className="px-3 py-2 font-medium">Source</th>
                <th scope="col" className="px-3 py-2 font-medium">Confidence</th>
                <th scope="col" className="px-3 py-2 font-medium">Status</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((t) => {
                const Icon = CATEGORY_ICON[t.category]
                return (
                  <tr
                    key={t.id}
                    tabIndex={0}
                    onClick={() => setSelected(t)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelected(t))}
                    className="cursor-pointer transition-colors hover:bg-accent/40 focus-visible:bg-accent/40 focus-visible:outline-none"
                  >
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">{t.id}</td>
                    <td className="max-w-[340px] px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Icon className={cn('size-3.5 shrink-0', SEVERITY_TEXT[t.severity])} aria-hidden="true" />
                        <span className="truncate font-medium">{t.title}</span>
                        {t.aiRelated && <Bot className="size-3.5 shrink-0 text-info" aria-label="AI-enabled" />}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <SeverityBadge severity={t.severity} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                      {t.region} <span className="font-mono text-[10px]">{t.province}</span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">{t.source}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular">
                        <span className="relative h-1 w-12 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                          <span className="absolute inset-y-0 left-0 bg-info" style={{ width: `${t.confidence}%` }} />
                        </span>
                        {t.confidence}%
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusPill status={t.status} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-[11px] text-muted-foreground tabular">{t.time}</td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-xs text-muted-foreground">
                    No incidents match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Infrastructure Dependency Map" description="Which sectors fail when another degrades · coloured by upstream risk">
        <DependencyMatrix />
      </Panel>

      <ThreatDrawer threat={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function StatusPill({ status }: { status: Threat['status'] }) {
  const cls =
    status === 'Active' ? 'text-high' : status === 'Monitoring' ? 'text-info' : 'text-muted-foreground'
  return (
    <span className={cn('flex items-center gap-1.5 text-[11px] font-medium', cls)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  )
}

function ThreatDrawer({ threat, onClose }: { threat: Threat | null; onClose: () => void }) {
  const affected = threat ? INFRASTRUCTURE.filter((i) => threat.affected.includes(i.id)) : []
  return (
    <Sheet open={!!threat} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {threat && (
          <>
            <SheetHeader className="gap-2 border-b p-5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">{threat.id}</span>
                <SeverityBadge severity={threat.severity} />
                <Tag>{threat.category}</Tag>
                {threat.aiRelated && <Tag className="border-info/30 bg-info/10 text-info">AI-enabled</Tag>}
              </div>
              <SheetTitle className="text-base leading-snug text-pretty">{threat.title}</SheetTitle>
              <SheetDescription className="text-xs">{threat.timestamp}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-5 p-5">
              <section className="flex flex-col gap-1.5">
                <h3 className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">Assessment</h3>
                <p className="text-sm leading-relaxed">{threat.summary}</p>
              </section>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border text-xs">
                {[
                  ['Region', `${threat.region}, ${threat.province}`],
                  ['Status', threat.status],
                  ['Source', threat.source],
                  ['Source type', threat.sourceType],
                  ['Confidence', `${threat.confidence}%`],
                  ['First seen', threat.time + ' ago'],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 bg-card p-2.5">
                    <dt className="text-[10px] text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <section className="flex flex-col gap-2">
                <h3 className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">Affected infrastructure</h3>
                <ul className="flex flex-col gap-1.5">
                  {affected.map((a) => {
                    const Icon = a.icon
                    return (
                      <li key={a.id} className="flex items-center gap-2.5 rounded-md border bg-surface px-2.5 py-2">
                        <Icon className={cn('size-3.5', SEVERITY_TEXT[a.severity])} aria-hidden="true" />
                        <span className="flex-1 text-xs font-medium">{a.name}</span>
                        <SeverityBadge severity={a.severity} />
                      </li>
                    )
                  })}
                </ul>
              </section>
              <section className="flex flex-col gap-2 rounded-md border border-primary/25 bg-primary/5 p-3">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <ShieldAlert className="size-3.5" aria-hidden="true" /> Household implication
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Your water and sanitation endurance (5 and 4 days) are below the expected disruption window. Prioritise
                  water storage before 18:00 Tuesday.
                </p>
              </section>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1">Add to watchlist</Button>
                <Button size="sm" variant="outline" className="flex-1">
                  Source <ExternalLink data-icon="inline-end" />
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
