export type Severity = 'normal' | 'elevated' | 'high' | 'critical'

export const SEVERITY_LABEL: Record<Severity, string> = {
  normal: 'Normal',
  elevated: 'Elevated',
  high: 'High',
  critical: 'Critical',
}

export const SEVERITY_TEXT: Record<Severity, string> = {
  normal: 'text-normal',
  elevated: 'text-elevated',
  high: 'text-high',
  critical: 'text-critical',
}

export const SEVERITY_BG: Record<Severity, string> = {
  normal: 'bg-normal',
  elevated: 'bg-elevated',
  high: 'bg-high',
  critical: 'bg-critical',
}

export const SEVERITY_SOFT: Record<Severity, string> = {
  normal: 'bg-normal/10 text-normal border-normal/25',
  elevated: 'bg-elevated/10 text-elevated border-elevated/25',
  high: 'bg-high/10 text-high border-high/25',
  critical: 'bg-critical/10 text-critical border-critical/25',
}

export const SEVERITY_HEX: Record<Severity, string> = {
  normal: '#22C55E',
  elevated: '#EAB308',
  high: '#F97316',
  critical: '#EF4444',
}

export const SEVERITY_RANK: Record<Severity, number> = {
  normal: 0,
  elevated: 1,
  high: 2,
  critical: 3,
}

export function severityForDays(days: number, target = 7): Severity {
  if (days >= target * 1.5) return 'normal'
  if (days >= target) return 'elevated'
  if (days >= target * 0.5) return 'high'
  return 'critical'
}
