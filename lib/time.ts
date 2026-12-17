/**
 * Pure date helpers. No ambient `new Date()` calls — every function that needs
 * "now" takes it as an argument, so the engine stays deterministic and testable
 * and no value can be accidentally frozen at build time by static prerendering.
 */

const MS_PER_DAY = 86_400_000

/** Midnight local time on the given date. */
export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/**
 * Parse a plain `YYYY-MM-DD` date as local midnight.
 *
 * `new Date('2026-12-16')` parses as UTC midnight, which lands on the previous
 * day for anyone west of Greenwich and shifts every expiry calculation by one.
 * Returns null for absent or unparseable input.
 */
export function parseISODate(value: string | null | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const [, y, m, d] = match
  const year = Number(y)
  const month = Number(m)
  const day = Number(d)
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const parsed = new Date(year, month - 1, day)
  // Rejects overflow such as 2026-02-31 rolling into March.
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null
  }
  return parsed
}

/** Whole days from `from` to `to`. Negative when `to` is in the past. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / MS_PER_DAY)
}

/**
 * Whole days until an ISO date, relative to `today`.
 * Negative means already expired. Null when there is no date to compare.
 */
export function daysUntil(value: string | null | undefined, today: Date): number | null {
  const target = parseISODate(value)
  if (!target) return null
  return daysBetween(today, target)
}

/** Formats a date as `YYYY-MM-DD` in local time (not UTC, which can shift the day). */
export function toISODate(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

/** Formats a day count as a short relative label, e.g. "in 12d", "today", "7d ago". */
export function formatDayDelta(days: number): string {
  if (days === 0) return 'today'
  return days > 0 ? `in ${days}d` : `${Math.abs(days)}d ago`
}
