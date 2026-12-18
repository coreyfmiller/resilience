import { describe, expect, it } from 'vitest'
import {
  HIDDEN_RESERVES,
  TREATMENTS,
  coversPathogens,
  freezeRisk,
  headspaceLitres,
  hiddenReserveLitres,
  rotationNote,
  treatmentGaps,
  uncoveredContaminants,
  type TreatmentMethod,
} from './water'

describe('hidden reserves', () => {
  it('puts the water heater first, because it dwarfs everything else', () => {
    expect(HIDDEN_RESERVES[0].id).toBe('water-heater')
    for (const other of HIDDEN_RESERVES.slice(1)) {
      expect(HIDDEN_RESERVES[0].litres).toBeGreaterThan(other.litres)
    }
  })

  it('finds enough to matter against daily need', () => {
    // A family of four needs about 16 L/day. The heater alone is ten days.
    const { litres } = hiddenReserveLitres()
    expect(litres).toBeGreaterThan(150)
    expect(litres / 16.76).toBeGreaterThan(10)
  })

  it('respects a known tank size', () => {
    const { litres } = hiddenReserveLitres({ waterHeaterLitres: 110 })
    expect(litres).toBe(130)
  })

  it('omits the heater entirely for a tankless system', () => {
    const { litres, breakdown } = hiddenReserveLitres({ waterHeaterLitres: 0 })
    expect(breakdown.some((b) => b.label === 'Water heater')).toBe(false)
    expect(litres).toBe(20)
  })

  it('only counts toilet cisterns when asked', () => {
    const without = hiddenReserveLitres().litres
    const withTanks = hiddenReserveLitres({ includeToiletTanks: true }).litres
    expect(withTanks).toBeGreaterThan(without)
  })

  it('warns about draining an electric heater dry', () => {
    expect(HIDDEN_RESERVES[0].caution).toContain('breaker')
  })

  it('flags toilet tablets as making cistern water unsafe', () => {
    const toilet = HIDDEN_RESERVES.find((r) => r.id === 'toilet-tanks')!
    expect(toilet.caution).toContain('tablets')
  })
})

describe('treatment coverage', () => {
  it('knows a microbial filter misses viruses', () => {
    // The single most common false sense of security in water preparedness.
    expect(TREATMENTS['filter-microbial'].misses).toContain('viruses')
    expect(uncoveredContaminants(['filter-microbial'])).toContain('viruses')
    expect(coversPathogens(['filter-microbial'])).toBe(false)
  })

  it('knows bleach misses Cryptosporidium', () => {
    expect(TREATMENTS.bleach.misses).toContain('crypto')
    expect(coversPathogens(['bleach'])).toBe(false)
  })

  it('accepts a filter plus a chemical as covering pathogens', () => {
    // The honest recommendation is two methods, not one product.
    expect(coversPathogens(['filter-microbial', 'chlorine-dioxide'])).toBe(true)
  })

  it('accepts boiling alone for pathogens', () => {
    expect(coversPathogens(['boiling'])).toBe(true)
  })

  it('leaves chemicals uncovered by everything except RO', () => {
    expect(uncoveredContaminants(['boiling', 'filter-microbial', 'chlorine-dioxide', 'uv']))
      .toContain('chemicals')
    expect(uncoveredContaminants(['reverse-osmosis'])).toHaveLength(0)
  })

  it('does not claim boiling removes chemicals', () => {
    expect(TREATMENTS.boiling.misses).toContain('chemicals')
    expect(TREATMENTS.boiling.note).toContain('concentrates')
  })

  it('distinguishes a purifier from a filter', () => {
    expect(TREATMENTS.purifier.handles).toContain('viruses')
    expect(TREATMENTS['filter-microbial'].handles).not.toContain('viruses')
  })

  it('notes UV fails in cloudy water', () => {
    expect(TREATMENTS.uv.note).toContain('cloudy')
  })
})

describe('treatment gaps', () => {
  it('is critical when there is no treatment at all', () => {
    const gaps = treatmentGaps([])
    expect(gaps[0].severity).toBe('critical')
    expect(gaps[0].detail).toContain('Boiling')
  })

  it('calls out the virus gap for a filter-only household', () => {
    const gaps = treatmentGaps(['filter-microbial'])
    expect(gaps.some((g) => g.title.includes('viruses'))).toBe(true)
  })

  it('calls out Cryptosporidium for a bleach-only household', () => {
    expect(treatmentGaps(['bleach']).some((g) => g.title.includes('Cryptosporidium'))).toBe(true)
  })

  it('reports no pathogen gaps for filter plus tablets', () => {
    const gaps = treatmentGaps(['filter-microbial', 'chlorine-dioxide'])
    expect(gaps.some((g) => g.title.includes('viruses'))).toBe(false)
    expect(gaps.some((g) => g.title.includes('Cryptosporidium'))).toBe(false)
  })

  it('warns when every method depends on energy', () => {
    const gaps = treatmentGaps(['boiling', 'uv'])
    expect(gaps.some((g) => g.title.includes('needs power or fuel'))).toBe(true)
  })

  it('does not raise that warning when a chemical is held', () => {
    const gaps = treatmentGaps(['boiling', 'chlorine-dioxide'])
    expect(gaps.some((g) => g.title.includes('needs power or fuel'))).toBe(false)
  })

  it('always mentions chemical contamination as out of scope', () => {
    const methods: TreatmentMethod[] = ['boiling', 'filter-microbial', 'chlorine-dioxide']
    expect(treatmentGaps(methods).some((g) => g.title.includes('chemical'))).toBe(true)
  })
})

describe('freezing', () => {
  it('is not a concern above freezing', () => {
    expect(freezeRisk('garage', 10, false).atRisk).toBe(false)
  })

  it('is critical for a garage in winter', () => {
    const risk = freezeRisk('garage', -10, true)
    expect(risk.atRisk).toBe(true)
    expect(risk.severity).toBe('critical')
    expect(risk.detail).toContain('9%')
  })

  it('is high for an unheated interior with no off-grid heat', () => {
    const risk = freezeRisk('unheated-interior', -10, false)
    expect(risk.atRisk).toBe(true)
    expect(risk.severity).toBe('high')
  })

  it('is only elevated for an unheated interior when heat survives an outage', () => {
    const risk = freezeRisk('unheated-interior', -10, true)
    expect(risk.atRisk).toBe(false)
    expect(risk.severity).toBe('elevated')
  })

  it('is not a concern in heated space', () => {
    expect(freezeRisk('heated-interior', -25, true).atRisk).toBe(false)
  })

  it('computes headspace from the real expansion figure', () => {
    expect(headspaceLitres(20)).toBeCloseTo(1.8, 1)
    expect(headspaceLitres(4)).toBeCloseTo(0.36, 2)
  })
})

describe('rotation guidance', () => {
  it('distinguishes bottled from home-stored tap water', () => {
    expect(rotationNote(true)).toContain('printed date')
    expect(rotationNote(false)).toContain('6 months')
  })

  it('mentions algae in clear containers', () => {
    expect(rotationNote(false)).toContain('algae')
  })
})
