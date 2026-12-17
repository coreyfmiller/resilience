import { describe, expect, it } from 'vitest'
import {
  celsiusDeltaToFahrenheit,
  celsiusToFahrenheit,
  fahrenheitDeltaToCelsius,
  fahrenheitToCelsius,
  formatDays,
  formatMass,
  formatTemperature,
  formatVolume,
  gallonsToLitres,
  kgToPounds,
  litresToGallons,
  poundsToKg,
  round,
} from './units'

describe('volume', () => {
  it('converts using the exact gallon definition', () => {
    expect(litresToGallons(3.785411784)).toBeCloseTo(1, 10)
    expect(gallonsToLitres(1)).toBeCloseTo(3.785411784, 10)
  })

  it('round-trips without drift', () => {
    expect(gallonsToLitres(litresToGallons(60))).toBeCloseTo(60, 10)
  })

  it('puts FEMA guidance where it should land', () => {
    // One US gallon per person per day is ~3.79 L, close to PHAC's 4 L.
    expect(gallonsToLitres(1)).toBeCloseTo(3.79, 2)
  })
})

describe('mass', () => {
  it('converts pounds and kilograms', () => {
    expect(poundsToKg(20)).toBeCloseTo(9.0718474, 6)
    expect(kgToPounds(9.0718474)).toBeCloseTo(20, 6)
  })
})

describe('temperature', () => {
  it('converts absolute temperatures', () => {
    expect(celsiusToFahrenheit(0)).toBe(32)
    expect(celsiusToFahrenheit(100)).toBe(212)
    expect(celsiusToFahrenheit(-40)).toBe(-40)
    expect(fahrenheitToCelsius(32)).toBe(0)
    expect(fahrenheitToCelsius(-40)).toBe(-40)
  })

  it('converts differences without the freezing-point offset', () => {
    // A 20-degree gap is 36 F-degrees, not 68 °F. Using the absolute formula
    // here would inflate every heating estimate.
    expect(celsiusDeltaToFahrenheit(20)).toBe(36)
    expect(celsiusToFahrenheit(20)).toBe(68)
    expect(celsiusDeltaToFahrenheit(20)).not.toBe(celsiusToFahrenheit(20))
  })

  it('round-trips differences', () => {
    expect(fahrenheitDeltaToCelsius(celsiusDeltaToFahrenheit(28))).toBeCloseTo(28, 10)
  })
})

describe('round', () => {
  it('rounds to the requested precision', () => {
    expect(round(1.2345, 2)).toBe(1.23)
    expect(round(1.2355, 2)).toBe(1.24)
    expect(round(2.5)).toBe(3)
  })

  it('handles the classic floating-point case', () => {
    expect(round(1.005, 2)).toBe(1.01)
  })

  it('handles negatives and passes through non-finite values', () => {
    expect(round(-1.235, 2)).toBe(-1.24)
    expect(round(Infinity)).toBe(Infinity)
    expect(Number.isNaN(round(NaN))).toBe(true)
  })
})

describe('display formatting', () => {
  it('formats volume per unit system', () => {
    expect(formatVolume(60, 'metric').text).toBe('60 L')
    expect(formatVolume(60, 'us').text).toBe('15.9 gal')
  })

  it('formats mass per unit system', () => {
    expect(formatMass(9.07, 'metric').text).toBe('9.1 kg')
    expect(formatMass(9.07, 'us').text).toBe('20 lb')
  })

  it('formats temperature per unit system', () => {
    expect(formatTemperature(15, 'metric').text).toBe('15°C')
    expect(formatTemperature(15, 'us').text).toBe('59°F')
  })
})

describe('formatDays', () => {
  it('uses hours below a day so short supply is not rounded up to one day', () => {
    expect(formatDays(0.5)).toBe('12 hours')
    expect(formatDays(0.25)).toBe('6 hours')
  })

  it('keeps one decimal in the range where it matters', () => {
    expect(formatDays(4.2)).toBe('4.2 days')
  })

  it('drops the decimal once the number is large', () => {
    expect(formatDays(21.4)).toBe('21 days')
  })

  it('reports empty and unlimited supply distinctly', () => {
    expect(formatDays(0)).toBe('none')
    expect(formatDays(-3)).toBe('none')
    expect(formatDays(Infinity)).toBe('indefinite')
  })
})
