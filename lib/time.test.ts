import { describe, expect, it } from 'vitest'
import { daysBetween, daysUntil, formatDayDelta, parseISODate, startOfDay, toISODate } from './time'

describe('parseISODate', () => {
  it('parses a plain date as local midnight, not UTC', () => {
    const d = parseISODate('2026-12-16')!
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(11)
    expect(d.getDate()).toBe(16)
    expect(d.getHours()).toBe(0)
  })

  it('does not drift a day in western timezones, unlike new Date(string)', () => {
    // The original code used `new Date('2026-12-16')`, which is UTC midnight and
    // reports as 15 Dec anywhere west of Greenwich. This is the regression guard.
    expect(parseISODate('2026-12-16')!.getDate()).toBe(16)
  })

  it('returns null for empty, absent or malformed input', () => {
    expect(parseISODate(null)).toBeNull()
    expect(parseISODate(undefined)).toBeNull()
    expect(parseISODate('')).toBeNull()
    expect(parseISODate('—')).toBeNull()
    expect(parseISODate('16-12-2026')).toBeNull()
    expect(parseISODate('2026-12')).toBeNull()
  })

  it('rejects dates that would silently roll over', () => {
    expect(parseISODate('2026-02-31')).toBeNull()
    expect(parseISODate('2026-13-01')).toBeNull()
    expect(parseISODate('2026-00-10')).toBeNull()
  })

  it('accepts a real leap day and rejects a fake one', () => {
    expect(parseISODate('2028-02-29')).not.toBeNull()
    expect(parseISODate('2026-02-29')).toBeNull()
  })
})

describe('daysBetween', () => {
  const today = new Date(2026, 11, 16)

  it('counts forward and backward', () => {
    expect(daysBetween(today, new Date(2026, 11, 26))).toBe(10)
    expect(daysBetween(today, new Date(2026, 11, 6))).toBe(-10)
    expect(daysBetween(today, today)).toBe(0)
  })

  it('ignores the time of day', () => {
    expect(daysBetween(new Date(2026, 11, 16, 23, 59), new Date(2026, 11, 17, 0, 1))).toBe(1)
  })

  it('stays correct across a daylight-saving boundary', () => {
    // US DST ends 1 Nov 2026; a naive ms/86400000 division yields 30.96 here.
    expect(daysBetween(new Date(2026, 9, 20), new Date(2026, 10, 19))).toBe(30)
  })

  it('crosses year boundaries', () => {
    expect(daysBetween(new Date(2026, 11, 31), new Date(2027, 0, 1))).toBe(1)
  })
})

describe('daysUntil', () => {
  const today = new Date(2026, 11, 16)

  it('reports days remaining against the supplied date', () => {
    expect(daysUntil('2026-12-31', today)).toBe(15)
    expect(daysUntil('2026-12-16', today)).toBe(0)
  })

  it('reports negative days for already-expired stock', () => {
    expect(daysUntil('2026-11-16', today)).toBe(-30)
  })

  it('returns null when an item has no expiry', () => {
    expect(daysUntil(null, today)).toBeNull()
  })

  it('is driven entirely by its argument, with no hidden clock', () => {
    const later = new Date(2027, 5, 1)
    expect(daysUntil('2026-12-31', today)).not.toBe(daysUntil('2026-12-31', later))
  })
})

describe('toISODate', () => {
  it('zero-pads and uses local time', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toISODate(new Date(2026, 11, 16))).toBe('2026-12-16')
  })

  it('round-trips through parseISODate', () => {
    const original = new Date(2026, 6, 4)
    expect(toISODate(parseISODate(toISODate(original))!)).toBe('2026-07-04')
  })

  it('does not shift the day late at night, unlike toISOString', () => {
    // new Date(2026, 11, 16, 23, 0).toISOString() yields 2026-12-17 in the Americas.
    expect(toISODate(new Date(2026, 11, 16, 23, 0))).toBe('2026-12-16')
  })
})

describe('startOfDay', () => {
  it('strips the time component', () => {
    const d = startOfDay(new Date(2026, 11, 16, 14, 37, 5))
    expect(d.getHours()).toBe(0)
    expect(d.getMinutes()).toBe(0)
    expect(d.getDate()).toBe(16)
  })
})

describe('formatDayDelta', () => {
  it('labels past, present and future', () => {
    expect(formatDayDelta(12)).toBe('in 12d')
    expect(formatDayDelta(0)).toBe('today')
    expect(formatDayDelta(-7)).toBe('7d ago')
  })
})
