import { describe, expect, it } from 'vitest'
import {
  HEAT_SOURCES,
  WOOD_CONDITION_FACTOR,
  ZONE_FACTOR,
  efficiencyForFuel,
  hasNoOffGridHeat,
  heatSourceStatus,
  heatingCapabilities,
  heatingRisks,
  isPiped,
  newHeatSourceId,
  surgeKwOf,
  type HeatSource,
  type HeatSourceType,
  type HeatingContext,
} from './heating'

function src(type: HeatSourceType, isPrimary = false): HeatSource {
  return { id: newHeatSourceId(), type, isPrimary }
}

const COLD: HeatingContext = { backupPowerKw: 0, outdoorTempC: -10 }
const DEEP_COLD: HeatingContext = { backupPowerKw: 0, outdoorTempC: -25 }

function withBackup(kw: number, tempC = -10): HeatingContext {
  return { backupPowerKw: kw, outdoorTempC: tempC }
}

/* ---------- The reported setup ---------- */

describe('a heat pump + electric furnace + wood stove + portable propane household', () => {
  const sources = [
    src('heat-pump', true),
    src('electric-furnace'),
    src('wood-stove'),
    src('propane-portable'),
  ]

  it('keeps only the fuel-burning sources when the grid is down', () => {
    const offGrid = heatSourceStatus(sources, COLD)
      .filter((s) => s.availableOffGrid)
      .map((s) => s.source.type)
    expect(offGrid).toEqual(['wood-stove', 'propane-portable'])
  })

  it('still rules out the electric furnace with a large generator', () => {
    // 15 kW running. Even a 10 kW standby does not cover it.
    const status = heatSourceStatus(sources, withBackup(10))
    const furnace = status.find((s) => s.source.type === 'electric-furnace')!
    expect(furnace.availableOffGrid).toBe(false)
    expect(furnace.reason).toContain('15 kW')
  })

  it('does not count the household as having no off-grid heat', () => {
    expect(hasNoOffGridHeat(sources, COLD)).toBe(false)
  })

  it('exposes wood and propane capabilities to the engine', () => {
    const caps = heatingCapabilities(sources, COLD)
    expect(caps['heat-with-wood']).toBe('working')
    expect(caps['heat-with-propane']).toBe('working')
  })
})

/* ---------- Startup surge ---------- */

describe('startup surge', () => {
  it('blocks a source that would run but cannot be started', () => {
    // Heat pump: 3.5 kW running, 3x surge. A 4 kW generator covers running but
    // not the 10.5 kW start. This is the classic generator-sizing mistake.
    const sources = [src('heat-pump', true)]
    const status = heatSourceStatus(sources, withBackup(4))[0]
    expect(status.drawKw).toBe(3.5)
    expect(status.surgeKw).toBeCloseTo(10.5, 1)
    expect(status.availableOffGrid).toBe(false)
    expect(status.surgeLimited).toBe(true)
    expect(status.reason).toContain('to start')
  })

  it('allows it once backup covers the surge', () => {
    const status = heatSourceStatus([src('heat-pump')], withBackup(11))[0]
    expect(status.availableOffGrid).toBe(true)
    expect(status.surgeLimited).toBe(false)
  })

  it('does not apply a surge to resistance heat, which has no motor', () => {
    expect(surgeKwOf(src('electric-baseboard'))).toBe(HEAT_SOURCES['electric-baseboard'].typicalDrawKw)
  })

  it('reports surge limiting as a distinct risk', () => {
    const risks = heatingRisks([src('oil-furnace', true)], withBackup(1), {
      hasCODetector: true,
      indoorTargetC: 15,
    })
    // 0.7 kW running, 2.5x surge = 1.75 kW. A 1 kW generator runs but cannot start it.
    expect(risks.some((r) => r.title.includes('cannot start your heating'))).toBe(true)
  })
})

/* ---------- Cold-weather derating ---------- */

describe('cold weather', () => {
  it('derates portable propane in deep cold', () => {
    const mild = efficiencyForFuel([src('propane-portable')], withBackup(0, 0), 'propane')!
    const deep = efficiencyForFuel([src('propane-portable')], DEEP_COLD, 'propane')!
    expect(deep).toBeLessThan(mild)
  })

  it('leaves wood unaffected by cold', () => {
    const mild = efficiencyForFuel([src('wood-stove')], withBackup(0, 0), 'wood')!
    const deep = efficiencyForFuel([src('wood-stove')], DEEP_COLD, 'wood')!
    expect(deep).toBe(mild)
  })

  it('flags the propane cylinder problem specifically', () => {
    const risks = heatingRisks([src('propane-portable', true)], DEEP_COLD, {
      hasCODetector: true,
      indoorTargetC: 15,
    })
    const derating = risks.find((r) => r.title.includes('degrades'))
    expect(derating?.detail).toContain('vaporise')
  })

  it('marks a heat pump as derated below its threshold', () => {
    const status = heatSourceStatus([src('heat-pump')], withBackup(12, -20))[0]
    expect(status.coldDerated).toBe(true)
  })
})

/* ---------- Appliance selection ---------- */

describe('efficiency uses the best available appliance', () => {
  it('prefers a stove over an open fireplace for the same wood', () => {
    const both = [src('wood-fireplace'), src('wood-stove')]
    expect(efficiencyForFuel(both, COLD, 'wood')).toBeCloseTo(0.7, 2)
  })

  it('falls back to the fireplace when that is all there is', () => {
    expect(efficiencyForFuel([src('wood-fireplace')], COLD, 'wood')).toBeCloseTo(0.1, 2)
  })

  it('returns undefined when nothing can burn the fuel, so it reads as stranded', () => {
    expect(efficiencyForFuel([src('wood-stove')], COLD, 'propane')).toBeUndefined()
    expect(efficiencyForFuel([src('heat-pump')], COLD, 'wood')).toBeUndefined()
  })

  it('does not credit a pellet stove with no power', () => {
    // 0.25 kW and a 2x surge, so it needs 0.5 kW to start.
    expect(efficiencyForFuel([src('pellet-stove')], withBackup(0), 'pellets')).toBeUndefined()
    expect(efficiencyForFuel([src('pellet-stove')], withBackup(1), 'pellets')).toBeCloseTo(0.75, 2)
  })
})

/* ---------- Piped gas ---------- */

describe('piped natural gas', () => {
  it('is recognised as piped rather than stored', () => {
    expect(isPiped('natural-gas')).toBe(true)
    expect(isPiped('propane')).toBe(false)
  })

  it('works in an outage once the blower has power', () => {
    // 0.5 kW running, 2.5x surge = 1.25 kW to start.
    const status = heatSourceStatus([src('gas-furnace', true)], withBackup(2))[0]
    expect(status.availableOffGrid).toBe(true)
  })

  it('does not work without enough backup for the blower', () => {
    expect(heatSourceStatus([src('gas-furnace', true)], withBackup(0))[0].availableOffGrid).toBe(false)
  })

  it('can be marked interrupted for earthquake planning', () => {
    const status = heatSourceStatus([src('gas-furnace', true)], {
      backupPowerKw: 5,
      outdoorTempC: -10,
      pipedGasAvailable: false,
    })[0]
    expect(status.availableOffGrid).toBe(false)
    expect(status.reason).toContain('interrupted')
  })
})

/* ---------- Zone heating ---------- */

describe('zone factors', () => {
  it('reduce demand substantially when retreating', () => {
    expect(ZONE_FACTOR['whole-home']).toBe(1)
    expect(ZONE_FACTOR['main-floor']).toBeLessThan(ZONE_FACTOR['whole-home'])
    expect(ZONE_FACTOR['single-room']).toBeLessThan(ZONE_FACTOR['main-floor'])
  })

  it('cut roughly two-thirds for a single room', () => {
    expect(ZONE_FACTOR['single-room']).toBeCloseTo(0.35, 2)
  })
})

describe('wood condition factors', () => {
  it('halve usable energy for green wood', () => {
    expect(WOOD_CONDITION_FACTOR.seasoned).toBe(1)
    expect(WOOD_CONDITION_FACTOR.green).toBeCloseTo(0.5, 2)
    expect(WOOD_CONDITION_FACTOR['partly-seasoned']).toBeGreaterThan(WOOD_CONDITION_FACTOR.green)
  })
})

/* ---------- Safety ---------- */

describe('safety risks', () => {
  it('raises a critical risk for unvented heat with no CO detector', () => {
    const risks = heatingRisks([src('propane-portable', true)], COLD, {
      hasCODetector: false,
      indoorTargetC: 15,
    })
    const co = risks.find((r) => r.title.includes('carbon monoxide'))
    expect(co?.severity).toBe('critical')
  })

  it('drops that risk once a detector is recorded', () => {
    const risks = heatingRisks([src('propane-portable', true)], COLD, {
      hasCODetector: true,
      indoorTargetC: 15,
    })
    expect(risks.find((r) => r.title.includes('No carbon monoxide detector'))).toBeUndefined()
  })

  it('still warns about ventilation even with a detector', () => {
    const risks = heatingRisks([src('kerosene-portable', true)], COLD, {
      hasCODetector: true,
      indoorTargetC: 15,
    })
    expect(risks.some((r) => r.title.includes('ventilation'))).toBe(true)
  })

  it('does not raise CO risks for vented appliances', () => {
    const risks = heatingRisks([src('wood-stove', true)], COLD, {
      hasCODetector: false,
      indoorTargetC: 15,
    })
    expect(risks.some((r) => r.title.includes('carbon monoxide'))).toBe(false)
  })

  it('raises a critical risk when nothing works off-grid', () => {
    const risks = heatingRisks([src('heat-pump', true), src('electric-furnace')], COLD, {
      hasCODetector: true,
      indoorTargetC: 15,
    })
    expect(risks.some((r) => r.title === 'No heat without the grid' && r.severity === 'critical')).toBe(true)
  })

  it('warns when the indoor target would freeze the plumbing', () => {
    const risks = heatingRisks([src('wood-stove', true)], COLD, {
      hasCODetector: true,
      indoorTargetC: 2,
    })
    expect(risks.some((r) => r.title.includes('frozen plumbing'))).toBe(true)
  })

  it('treats an empty heating setup as having no off-grid heat', () => {
    expect(hasNoOffGridHeat([], COLD)).toBe(true)
  })
})
