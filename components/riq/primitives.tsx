import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, FlaskConical, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SEVERITY_BG, SEVERITY_LABEL, SEVERITY_SOFT, type Severity } from '@/lib/severity'

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  id?: string
}) {
  return (
    <section
      id={id}
      aria-label={typeof title === 'string' ? title : undefined}
      className={cn('flex min-w-0 flex-col rounded-md border bg-card text-card-foreground', className)}
    >
      {(title || actions) && (
        <header className="flex min-h-11 items-center justify-between gap-3 border-b px-4 py-2.5">
          <div className="flex min-w-0 flex-col">
            {title && <h2 className="truncate text-[13px] font-semibold tracking-tight">{title}</h2>}
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn('flex-1 p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

export function SeverityBadge({ severity, className, label }: { severity: Severity; className?: string; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1.5 rounded-sm border px-1.5 text-[10px] font-semibold tracking-wide uppercase',
        SEVERITY_SOFT[severity],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', SEVERITY_BG[severity])} aria-hidden="true" />
      {label ?? SEVERITY_LABEL[severity]}
    </span>
  )
}

export function SeverityDot({ severity, pulse, className }: { severity: Severity; pulse?: boolean; className?: string }) {
  return (
    <span className={cn('relative inline-flex size-2 shrink-0', className)} aria-hidden="true">
      {pulse && <span className={cn('riq-pulse absolute inset-0 rounded-full', SEVERITY_BG[severity])} />}
      <span className={cn('relative size-2 rounded-full', SEVERITY_BG[severity])} />
    </span>
  )
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-sm border bg-muted/60 px-1.5 text-[10px] font-medium text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center gap-1 rounded-sm border border-info/30 bg-info/10 px-1.5 font-mono text-[10px] font-medium tracking-wider text-info uppercase',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      Demo data
    </span>
  )
}

export function Trend({ value, suffix = '', invert = false }: { value: number; suffix?: string; invert?: boolean }) {
  const up = value > 0
  const flat = value === 0
  const good = flat ? null : invert ? !up : up
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-mono text-[11px] tabular',
        good === null ? 'text-muted-foreground' : good ? 'text-normal' : 'text-critical',
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {up ? '+' : ''}
      {value}
      {suffix}
    </span>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && (
          <p className="font-mono text-[11px] font-medium tracking-widest text-primary uppercase">{eyebrow}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
          <DemoBadge />
        </div>
        {description && <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  unit,
  icon,
  footer,
  accent,
  className,
}: {
  label: string
  value: ReactNode
  unit?: string
  icon?: ReactNode
  footer?: ReactNode
  accent?: Severity | 'primary' | 'info'
  className?: string
}) {
  const accentBar =
    accent === 'primary' ? 'bg-primary' : accent === 'info' ? 'bg-info' : accent ? SEVERITY_BG[accent] : 'bg-transparent'
  return (
    <div className={cn('relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-md border bg-card p-4', className)}>
      <span className={cn('absolute inset-x-0 top-0 h-px', accentBar)} aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <p className="flex items-baseline gap-1 text-2xl font-semibold tracking-tight tabular">
        {value}
        {unit && <span className="text-sm font-medium text-muted-foreground">{unit}</span>}
      </p>
      {footer && <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{footer}</div>}
    </div>
  )
}

export function Meter({ value, max = 100, severity, className }: { value: number; max?: number; severity?: Severity; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', className)} role="presentation">
      <div className={cn('h-full rounded-full', severity ? SEVERITY_BG[severity] : 'bg-primary')} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'sm',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
  size?: 'sm' | 'xs'
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex items-center rounded-md border bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-6 px-2 text-[11px]',
            value === o.value ? 'bg-accent text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
