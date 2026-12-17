import { AlertTriangle, Clock, Gauge, ShieldAlert, Siren } from 'lucide-react'
import { SeverityBadge, Trend } from '@/components/riq/primitives'
import { cn } from '@/lib/utils'
import { SEVERITY_BG, type Severity } from '@/lib/severity'

function CardShell({ label, icon: Icon, children, accent }: { label: string; icon: typeof Gauge; children: React.ReactNode; accent: string }) {
  return (
    <div className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-md border bg-card p-4 transition-colors hover:border-muted-foreground/30">
      <span className={cn('absolute inset-x-0 top-0 h-px', accent)} aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      {children}
    </div>
  )
}

const LEVELS: Severity[] = ['normal', 'elevated', 'high', 'critical']

export function SummaryCards() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <CardShell label="Regional Threat Level" icon={ShieldAlert} accent="bg-elevated">
        <div className="flex items-center justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight text-elevated">Elevated</p>
          <Trend value={1} suffix=" lvl" invert />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-4 gap-1" aria-hidden="true">
            {LEVELS.map((l, i) => (
              <span key={l} className={cn('h-1.5 rounded-[1px]', i <= 1 ? SEVERITY_BG[l] : 'bg-muted')} />
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">Raised 06:10 AST · storm + fuel supply</p>
        </div>
      </CardShell>

      <CardShell label="Household Preparedness" icon={Gauge} accent="bg-primary">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight tabular">
            68<span className="text-sm font-medium text-muted-foreground">/100</span>
          </p>
          <Trend value={5} suffix=" pts" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-[68%] rounded-full bg-primary" />
          </div>
          <p className="text-[11px] text-muted-foreground">Top 34% of regional households</p>
        </div>
      </CardShell>

      <CardShell label="Estimated Endurance" icon={Clock} accent="bg-high">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight tabular">
            8<span className="text-sm font-medium text-muted-foreground"> days</span>
          </p>
          <Trend value={2} suffix="d" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="relative h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-[26.6%] rounded-full bg-high" />
          </div>
          <p className="text-[11px] text-muted-foreground">Limited by water · 30-day target</p>
        </div>
      </CardShell>

      <CardShell label="Active Regional Alerts" icon={Siren} accent="bg-high">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight tabular">4</p>
          <Trend value={2} invert />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <SeverityBadge severity="high" label="2 High" />
          <SeverityBadge severity="elevated" label="2 Elev." />
        </div>
      </CardShell>

      <CardShell label="Critical Preparedness Gaps" icon={AlertTriangle} accent="bg-critical">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight text-critical tabular">3</p>
          <Trend value={-1} invert />
        </div>
        <ul className="flex flex-wrap gap-1.5 text-[11px]">
          {['Water', 'Sanitation', 'Backup power'].map((g) => (
            <li key={g} className="rounded-sm border border-critical/25 bg-critical/10 px-1.5 leading-5 text-critical">
              {g}
            </li>
          ))}
        </ul>
      </CardShell>
    </div>
  )
}
