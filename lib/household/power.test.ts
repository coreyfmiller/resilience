import { describe, expect, it } from 'vitest'
import {
  APPLIANCES,
  APPLIANCES_BY_ID,
  COLD_HOLD_HOURS,
  analyseLoads,
  assessBackup,
  powerDependencies,
  type LoadEntry,
} from './power'

describe('appliance catalogue', () => {
  it('has unique ids', () => {
    const ids = APPLIANCES.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses realistic duty cycles rather than assuming continuous draw', () => {
    const fridge = APPLIANCES_BY_ID['fridge-freezer']
    expect(fridge.dutyCycle).toBeGreaterThan(0.2)
    expect(fridge.dutyCycle).toBeLessThan(0.5)
  })

  it('gives motors a surge multiplier and resistive loads none', () => {
    expect(APPLIANCES_BY_ID['fridge-freezer'].surgeMultiplier).toBeGreaterThan(3)
    expect(APPLIANCES_BY_ID['led-lighting'].surgeMultiplier).toBe(1)
  })

  it('separates the two CPAP configurations, because the heater dominates', () => {
    expect(APPLIANCES_BY_ID['cpap-humidified'].runningW).toBeGreaterThan(
      APPLIANCES_BY_ID['cpap'].runningW * 2,
    )
  })

  it('marks the oxygen concentrator as a continuous life-critical load', () => {
    const o2 = APPLIANCES_BY_ID['oxygen-concentrator']
    expect(o2.criticality).toBe('life-critical')
    expect(o2.dutyCycle).toBe(1)
    expect(o2.runningW).toBeGreaterThan(300)
  })
})

describe('analyseLoads', () => {
  it('computes daily energy from duty cycle, not nameplate', () => {
    const analysis = analyseLoads([{ applianceId: 'fridge-freezer', count: 1 }])
    // 150 W × 24 h × 0.33 ≈ 1.19 kWh, not 3.6 kWh.
    expect(analysis.dailyKwh).toBeCloseTo(1.19, 1)
    expect(analysis.dailyKwh).toBeLessThan(1.5)
  })

  it('reports the largest single surge rather than the sum', () => {
    // Summing surges assumes simultaneous startup, which does not happen, and
    // pushes people toward buying far more generator than they need.
    const analysis = analyseLoads([
      { applianceId: 'fridge-freezer', count: 1 },
      { applianceId: 'well-pump', count: 1 },
    ])
    expect(analysis.largestSurgeKw).toBeCloseTo(3, 1)
    expect(analysis.largestSurgeKw).toBeLessThan(
      (150 * 6) / 1000 + (1000 * 3) / 1000,
    )
  })

  it('isolates life-critical load from everything else', () => {
    const analysis = analyseLoads([
      { applianceId: 'oxygen-concentrator', count: 1 },
      { applianceId: 'led-lighting', count: 1 },
      { applianceId: 'microwave', count: 1 },
    ])
    expect(analysis.lifeCriticalKw).toBeCloseTo(0.45, 2)
    expect(analysis.lifeCriticalKwh).toBeGreaterThan(10)
  })

  it('shows an oxygen concentrator dominating a household', () => {
    const analysis = analyseLoads([
      { applianceId: 'oxygen-concentrator', count: 1 },
      { applianceId: 'fridge-freezer', count: 1 },
      { applianceId: 'led-lighting', count: 1 },
    ])
    expect(analysis.perAppliance[0].spec.id).toBe('oxygen-concentrator')
    expect(analysis.perAppliance[0].dailyKwh).toBeGreaterThan(analysis.dailyKwh * 0.7)
  })

  it('honours a duty cycle override', () => {
    const base = analyseLoads([{ applianceId: 'fridge-freezer', count: 1 }]).dailyKwh
    const halved = analyseLoads([
      { applianceId: 'fridge-freezer', count: 1, dutyCycleOverride: 0.165 },
    ]).dailyKwh
    expect(halved).toBeCloseTo(base / 2, 1)
  })

  it('omits excluded appliances', () => {
    const analysis = analyseLoads([
      { applianceId: 'fridge-freezer', count: 1 },
      { applianceId: 'microwave', count: 1, excluded: true },
    ])
    expect(analysis.perAppliance.some((a) => a.spec.id === 'microwave')).toBe(false)
  })

  it('scales with count', () => {
    const one = analyseLoads([{ applianceId: 'chest-freezer', count: 1 }]).dailyKwh
    const two = analyseLoads([{ applianceId: 'chest-freezer', count: 2 }]).dailyKwh
    expect(two).toBeCloseTo(one * 2, 1)
  })

  it('ignores unknown appliance ids rather than throwing', () => {
    expect(analyseLoads([{ applianceId: 'nope', count: 1 }]).dailyKwh).toBe(0)
  })

  it('handles an empty list', () => {
    const analysis = analyseLoads([])
    expect(analysis.dailyKwh).toBe(0)
    expect(analysis.largestSurgeKw).toBe(0)
  })
})

describe('assessBackup', () => {
  const medical = analyseLoads([
    { applianceId: 'oxygen-concentrator', count: 1 },
    { applianceId: 'fridge-freezer', count: 1 },
  ])

  it('is critical when life-critical equipment has no backup at all', () => {
    const result = assessBackup(medical, 0)
    expect(result.problems[0].severity).toBe('critical')
    expect(result.coversLifeCritical).toBe(false)
  })

  it('is only high when nothing life-critical is at stake', () => {
    const comfort = analyseLoads([{ applianceId: 'led-lighting', count: 1 }])
    expect(assessBackup(comfort, 0).problems[0].severity).toBe('high')
  })

  it('flags a generator that runs but cannot start the largest motor', () => {
    // Fridge surges to ~0.9 kW; a 0.5 kW inverter runs it and cannot start it.
    const fridge = analyseLoads([{ applianceId: 'fridge-freezer', count: 1 }])
    const result = assessBackup(fridge, 0.5)
    expect(result.coversSurge).toBe(false)
    expect(result.problems.some((p) => p.title.includes('cannot start'))).toBe(true)
  })

  it('names the appliance responsible for the surge', () => {
    const analysis = analyseLoads([{ applianceId: 'well-pump', count: 1 }])
    const result = assessBackup(analysis, 1.5)
    expect(result.problems.some((p) => p.detail.includes('Well pump'))).toBe(true)
  })

  it('accepts a correctly sized system', () => {
    const analysis = analyseLoads([
      { applianceId: 'fridge-freezer', count: 1 },
      { applianceId: 'led-lighting', count: 1 },
      { applianceId: 'phone-charging', count: 1 },
    ])
    const result = assessBackup(analysis, 3.5)
    expect(result.coversRunning).toBe(true)
    expect(result.coversSurge).toBe(true)
    expect(result.problems).toHaveLength(0)
  })

  it('treats inability to run everything at once as the mildest problem', () => {
    const analysis = analyseLoads([
      { applianceId: 'window-ac', count: 3 },
      { applianceId: 'led-lighting', count: 1 },
    ])
    const result = assessBackup(analysis, 3.1)
    expect(result.problems.every((p) => p.severity !== 'critical')).toBe(true)
  })
})

describe('cross-resource dependencies', () => {
  it('reports that a well with no backup means no water', () => {
    const entries: LoadEntry[] = [{ applianceId: 'well-pump', count: 1 }]
    const deps = powerDependencies(entries, 0)
    const water = deps.find((d) => d.resource === 'water')!
    expect(water.detail).toContain('whatever is stored')
  })

  it('reports the well as sustained when backup covers the surge', () => {
    const deps = powerDependencies([{ applianceId: 'well-pump', count: 1 }], 4)
    expect(deps.find((d) => d.resource === 'water')!.detail).toContain('keeps producing')
  })

  it('treats generator fuel as a water supply when on a well', () => {
    const deps = powerDependencies([{ applianceId: 'well-pump', count: 1 }], 4)
    expect(deps.find((d) => d.resource === 'water')!.detail).toContain('water supply')
  })

  it('flags a sump pump that cannot run, noting storms cause both', () => {
    const deps = powerDependencies([{ applianceId: 'sump-pump', count: 1 }], 0.5)
    expect(deps.some((d) => d.detail.includes('outage together'))).toBe(true)
  })

  it('does not flag a sump pump that is covered', () => {
    expect(powerDependencies([{ applianceId: 'sump-pump', count: 1 }], 4)).toHaveLength(0)
  })

  it('suggests a cooler over a fridge for medication', () => {
    const deps = powerDependencies([{ applianceId: 'medical-fridge', count: 1 }], 0)
    expect(deps.find((d) => d.resource === 'medical')!.detail).toContain('cooler')
  })

  it('reports nothing when no dependent appliances exist', () => {
    expect(powerDependencies([{ applianceId: 'led-lighting', count: 1 }], 0)).toHaveLength(0)
  })
})

describe('cold hold times', () => {
  it('rates a full freezer far longer than a fridge', () => {
    expect(COLD_HOLD_HOURS.freezerFull).toBeGreaterThan(COLD_HOLD_HOURS.fridge * 10)
  })

  it('halves for a half-full freezer', () => {
    expect(COLD_HOLD_HOURS.freezerHalf).toBe(COLD_HOLD_HOURS.freezerFull / 2)
  })
})
