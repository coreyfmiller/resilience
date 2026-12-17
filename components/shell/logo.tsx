import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="6" className="fill-primary/15 stroke-primary/40" strokeWidth="1" />
      <path d="M16 6 L25 11 V21 L16 26 L7 21 V11 Z" fill="none" className="stroke-primary" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.5 16.5 H13 L14.8 12.5 L17.4 20 L19.2 16.5 H22.5" fill="none" className="stroke-info" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight">
            Resilience<span className="text-primary">IQ</span>
          </span>
          <span className="mt-1 font-mono text-[9px] tracking-[0.18em] text-muted-foreground uppercase">Threat · Readiness</span>
        </div>
      )}
    </div>
  )
}
