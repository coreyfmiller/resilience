/**
 * Unit handling.
 *
 * The engine computes exclusively in SI: litres, kilocalories, watt-hours,
 * megajoules, kilograms, °C. Conversion to whatever the user reads happens
 * here, at the presentation boundary, and nowhere else.
 *
 * This exists because the audience is all of North America. A household in Ohio
 * thinks in gallons and °F; one in Halifax thinks litres and °C. Mixing the two
 * inside the calculations is how you ship a tool that tells someone they have
 * four times more water than they do.
 */

export type UnitSystem = 'metric' | 'us'

/* ---------- Exact conversion factors ---------- */

/** Exact by international definition. */
export const LITRES_PER_US_GALLON = 3.785411784
export const KG_PER_POUND = 0.45359237

/** 1 kcal = 4.184 kJ (thermochemical calorie). */
export const KJ_PER_KCAL = 4.184

/** 1 kWh = 3.6 MJ. */
export const MJ_PER_KWH = 3.6

/* ---------- Volume ---------- */

export function litresToGallons(litres: number): number {
  return litres / LITRES_PER_US_GALLON
}

export function gallonsToLitres(gallons: number): number {
  return gallons * LITRES_PER_US_GALLON
}

/* ---------- Mass ---------- */

export function kgToPounds(kg: number): number {
  return kg / KG_PER_POUND
}

export function poundsToKg(pounds: number): number {
  return pounds * KG_PER_POUND
}

/* ---------- Temperature ---------- */

export function celsiusToFahrenheit(c: number): number {
  return c * 9 / 5 + 32
}

export function fahrenheitToCelsius(f: number): number {
  return (f - 32) * 5 / 9
}

/**
 * Temperature *differences* scale without the 32° offset.
 *
 * Heating demand is driven by the gap between indoor and outdoor temperature,
 * not by absolute temperature. Converting a 20-degree difference with the
 * absolute formula gives 68, which is wrong by a factor that silently inflates
 * every fuel estimate.
 */
export function celsiusDeltaToFahrenheit(delta: number): number {
  return delta * 9 / 5
}

export function fahrenheitDeltaToCelsius(delta: number): number {
  return delta * 5 / 9
}

/* ---------- Energy ---------- */

export function kcalToKj(kcal: number): number {
  return kcal * KJ_PER_KCAL
}

export function kwhToMj(kwh: number): number {
  return kwh * MJ_PER_KWH
}

export function mjToKwh(mj: number): number {
  return mj / MJ_PER_KWH
}

/* ---------- Display ---------- */

/**
 * Round to a number of decimals without floating-point artefacts.
 * `round(1.005, 2)` returns 1.01, where naive `toFixed` returns "1.00".
 */
export function round(value: number, decimals = 0): number {
  if (!Number.isFinite(value)) return value
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON * Math.sign(value) * Math.abs(value)) * factor) / factor
}

export type Formatted = { value: number; unit: string; text: string }

/** Formats a volume for display in the user's system. */
export function formatVolume(litres: number, system: UnitSystem, decimals = 1): Formatted {
  const metric = system === 'metric'
  const value = round(metric ? litres : litresToGallons(litres), decimals)
  const unit = metric ? 'L' : 'gal'
  return { value, unit, text: `${value} ${unit}` }
}

/** Formats a mass for display in the user's system. */
export function formatMass(kg: number, system: UnitSystem, decimals = 1): Formatted {
  const metric = system === 'metric'
  const value = round(metric ? kg : kgToPounds(kg), decimals)
  const unit = metric ? 'kg' : 'lb'
  return { value, unit, text: `${value} ${unit}` }
}

/** Formats an absolute temperature for display in the user's system. */
export function formatTemperature(celsius: number, system: UnitSystem, decimals = 0): Formatted {
  const metric = system === 'metric'
  const value = round(metric ? celsius : celsiusToFahrenheit(celsius), decimals)
  const unit = metric ? '°C' : '°F'
  return { value, unit, text: `${value}${unit}` }
}

/**
 * Formats a duration in days as something a person would say.
 * Fractional days matter near the bottom of the range: "0.5 days of water"
 * must not round to "1 day".
 */
export function formatDays(days: number): string {
  if (!Number.isFinite(days)) return 'indefinite'
  if (days <= 0) return 'none'
  if (days < 1) return `${round(days * 24)} hours`
  if (days < 10) return `${round(days, 1)} days`
  return `${round(days)} days`
}
