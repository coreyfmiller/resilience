/**
 * Electrical load: what actually runs, what it costs, and what depends on it.
 *
 * A single "essential daily kWh" number hides the things that decide outcomes:
 *
 *  - An oxygen concentrator draws 300-600 W continuously. A CPAP draws 40 W.
 *    Both are "medical equipment" and they are not remotely comparable.
 *  - A well pump draws about 1 kW running and three times that starting. If the
 *    household is on a well, no power means no water at all — and nobody thinks
 *    of their well as an electrical appliance until the lights go out.
 *  - A fridge runs roughly a third of the time. Sizing from its nameplate
 *    overstates daily consumption threefold; sizing a generator from the same
 *    figure understates the surge it has to survive.
 *  - A sump pump failing is not an inconvenience in a flood-prone basement.
 */

/* ---------- Loads ---------- */

export type LoadCategory = 'medical' | 'water' | 'food' | 'heating' | 'comfort' | 'communication'

export type LoadCriticality =
  /** Someone is harmed without it. */
  | 'life-critical'
  /** Causes cascading loss — water, heat, flooding. */
  | 'essential'
  /** Prevents significant loss, such as food spoilage. */
  | 'important'
  /** Quality of life. */
  | 'optional'

export type ApplianceSpec = {
  id: string
  label: string
  category: LoadCategory
  criticality: LoadCriticality
  /** Power while actually running, watts. */
  runningW: number
  /** Startup multiple. Motors and compressors pull several times running. */
  surgeMultiplier: number
  /**
   * Fraction of the day actually drawing power.
   *
   * This is the correction that makes daily energy estimates realistic: a
   * fridge cycles, a CPAP runs only overnight, a well pump runs minutes a day.
   */
  dutyCycle: number
  note?: string
}

/**
 * Typical household loads.
 *
 * Figures are nameplate-typical rather than measured, and vary by model. The
 * duty cycles matter more than the watts for sizing storage, and the surge
 * multipliers matter more than either for sizing a generator.
 */
export const APPLIANCES: ApplianceSpec[] = [
  /* Medical — these set the floor, not the ceiling */
  {
    id: 'oxygen-concentrator',
    label: 'Oxygen concentrator',
    category: 'medical',
    criticality: 'life-critical',
    runningW: 450,
    surgeMultiplier: 2,
    dutyCycle: 1,
    note: 'Runs continuously at several hundred watts — about 10 kWh a day on its own, more than most backup systems deliver. If someone depends on one, the plan is a generator plus cylinders, not batteries.',
  },
  {
    id: 'cpap',
    label: 'CPAP (no humidifier)',
    category: 'medical',
    criticality: 'life-critical',
    runningW: 40,
    surgeMultiplier: 1.2,
    dutyCycle: 0.33,
    note: 'Modest — a 500 Wh power station covers several nights. Switch the humidifier and heated hose off; they can quadruple the draw.',
  },
  {
    id: 'cpap-humidified',
    label: 'CPAP with heated humidifier',
    category: 'medical',
    criticality: 'life-critical',
    runningW: 95,
    surgeMultiplier: 1.2,
    dutyCycle: 0.33,
    note: 'The heater is most of this. Turning it off is the single easiest power saving in a medical setup.',
  },
  {
    id: 'nebulizer',
    label: 'Nebulizer',
    category: 'medical',
    criticality: 'life-critical',
    runningW: 120,
    surgeMultiplier: 2,
    dutyCycle: 0.02,
    note: 'Brief sessions, so the energy cost is trivial — but it must work on demand.',
  },
  {
    id: 'medical-fridge',
    label: 'Medication refrigeration',
    category: 'medical',
    criticality: 'life-critical',
    runningW: 80,
    surgeMultiplier: 5,
    dutyCycle: 0.35,
    note: 'For insulin and similar. A small cooler with ice packs is often a better answer than running a fridge.',
  },

  /* Water — the dependency people miss */
  {
    id: 'well-pump',
    label: 'Well pump (1/2 HP submersible)',
    category: 'water',
    criticality: 'essential',
    runningW: 1000,
    surgeMultiplier: 3,
    dutyCycle: 0.03,
    note: 'Little daily energy, but about 3 kW to start. If you are on a well, no power means no water — and most people never think of the well as an appliance until it stops.',
  },
  {
    id: 'booster-pump',
    label: 'Pressure booster pump',
    category: 'water',
    criticality: 'important',
    runningW: 600,
    surgeMultiplier: 3,
    dutyCycle: 0.03,
  },
  {
    id: 'sump-pump',
    label: 'Sump pump',
    category: 'water',
    criticality: 'essential',
    runningW: 900,
    surgeMultiplier: 3,
    dutyCycle: 0.05,
    note: 'In a flood-prone basement this is not optional. Storms cause both the water and the outage at the same time, which is the whole problem.',
  },

  /* Food */
  {
    id: 'fridge-freezer',
    label: 'Fridge/freezer',
    category: 'food',
    criticality: 'important',
    runningW: 150,
    surgeMultiplier: 6,
    dutyCycle: 0.33,
    note: 'Cycles about a third of the time, so roughly 1.2 kWh a day — but it needs close to 1 kW for a moment when the compressor starts. Kept shut, a full freezer holds safe temperature about 48 hours, a fridge about 4.',
  },
  {
    id: 'chest-freezer',
    label: 'Chest freezer',
    category: 'food',
    criticality: 'important',
    runningW: 120,
    surgeMultiplier: 6,
    dutyCycle: 0.3,
    note: 'Better insulated than an upright and loses cold more slowly, because cold air does not fall out when opened.',
  },

  /* Heating support */
  {
    id: 'furnace-blower',
    label: 'Furnace blower',
    category: 'heating',
    criticality: 'essential',
    runningW: 600,
    surgeMultiplier: 3,
    dutyCycle: 0.3,
    note: 'What makes an oil or gas furnace generator-friendly: the fuel does the heating, electricity only moves the air.',
  },
  {
    id: 'pellet-stove-power',
    label: 'Pellet stove auger and fan',
    category: 'heating',
    criticality: 'essential',
    runningW: 250,
    surgeMultiplier: 2,
    dutyCycle: 0.5,
  },

  /* Communication and light */
  {
    id: 'phone-charging',
    label: 'Phone and tablet charging',
    category: 'communication',
    criticality: 'important',
    runningW: 15,
    surgeMultiplier: 1,
    dutyCycle: 0.25,
  },
  {
    id: 'router',
    label: 'Internet router and modem',
    category: 'communication',
    criticality: 'optional',
    runningW: 20,
    surgeMultiplier: 1,
    dutyCycle: 1,
    note: 'Pointless if the provider is also down, which in a wide outage it usually is.',
  },
  {
    id: 'led-lighting',
    label: 'LED lighting (whole home)',
    category: 'comfort',
    criticality: 'important',
    runningW: 60,
    surgeMultiplier: 1,
    dutyCycle: 0.2,
    note: 'Negligible. Lighting is never what strains a backup system.',
  },

  /* Comfort */
  {
    id: 'microwave',
    label: 'Microwave',
    category: 'comfort',
    criticality: 'optional',
    runningW: 1200,
    surgeMultiplier: 1.2,
    dutyCycle: 0.02,
  },
  {
    id: 'window-ac',
    label: 'Window air conditioner',
    category: 'comfort',
    criticality: 'important',
    runningW: 1000,
    surgeMultiplier: 3,
    dutyCycle: 0.5,
    note: 'In a heat emergency this moves from comfort to essential, particularly for the elderly.',
  },
]

export const APPLIANCES_BY_ID: Record<string, ApplianceSpec> = Object.fromEntries(
  APPLIANCES.map((a) => [a.id, a]),
)

/* ---------- A household's load list ---------- */

export type LoadEntry = {
  applianceId: string
  /** How many of them. */
  count: number
  /** Overrides the catalogue duty cycle when the user knows better. */
  dutyCycleOverride?: number
  /** Excluded from the backup plan — recorded but deliberately not powered. */
  excluded?: boolean
}

export type LoadAnalysis = {
  /** Energy needed per day, kWh. */
  dailyKwh: number
  /** Largest continuous draw if everything ran at once, kW. */
  peakRunningKw: number
  /** Largest single startup surge, kW. Generators must survive this. */
  largestSurgeKw: number
  /** Sum of running loads for life-critical items only, kW. */
  lifeCriticalKw: number
  /** Daily energy for life-critical items only, kWh. */
  lifeCriticalKwh: number
  perAppliance: {
    spec: ApplianceSpec
    count: number
    dailyKwh: number
    runningKw: number
    surgeKw: number
  }[]
}

/**
 * Energy and power from a load list.
 *
 * Daily energy uses duty cycle; generator sizing uses the largest *single*
 * surge, because startups are instantaneous and do not realistically coincide.
 * Summing all surges would produce an absurd figure and push people toward
 * buying far more generator than they need.
 */
export function analyseLoads(entries: LoadEntry[]): LoadAnalysis {
  const perAppliance = entries
    .filter((e) => !e.excluded)
    .map((entry) => {
      const spec = APPLIANCES_BY_ID[entry.applianceId]
      if (!spec) return null
      const count = Math.max(0, entry.count)
      const duty = entry.dutyCycleOverride ?? spec.dutyCycle
      const runningKw = (spec.runningW * count) / 1000
      return {
        spec,
        count,
        dailyKwh: round2((spec.runningW * count * 24 * duty) / 1000),
        runningKw: round2(runningKw),
        surgeKw: round2((spec.runningW * spec.surgeMultiplier) / 1000),
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  const lifeCritical = perAppliance.filter((a) => a.spec.criticality === 'life-critical')

  return {
    dailyKwh: round2(perAppliance.reduce((sum, a) => sum + a.dailyKwh, 0)),
    peakRunningKw: round2(perAppliance.reduce((sum, a) => sum + a.runningKw, 0)),
    largestSurgeKw: round2(Math.max(0, ...perAppliance.map((a) => a.surgeKw))),
    lifeCriticalKw: round2(lifeCritical.reduce((sum, a) => sum + a.runningKw, 0)),
    lifeCriticalKwh: round2(lifeCritical.reduce((sum, a) => sum + a.dailyKwh, 0)),
    perAppliance: perAppliance.sort((a, b) => b.dailyKwh - a.dailyKwh),
  }
}

/* ---------- Backup sizing ---------- */

export type BackupAdequacy = {
  /** Can carry the continuous load. */
  coversRunning: boolean
  /** Can start the worst appliance. */
  coversSurge: boolean
  /** Can carry life-critical loads alone. */
  coversLifeCritical: boolean
  problems: { severity: 'critical' | 'high' | 'elevated'; title: string; detail: string }[]
}

/**
 * Whether backup power is actually adequate.
 *
 * Deliberately checks surge separately from running load, because a generator
 * sized to the running figure is the most common and most disappointing
 * mistake in home backup power.
 */
export function assessBackup(analysis: LoadAnalysis, backupKw: number): BackupAdequacy {
  const problems: BackupAdequacy['problems'] = []

  const coversRunning = backupKw >= analysis.peakRunningKw
  const coversSurge = backupKw >= analysis.largestSurgeKw
  const coversLifeCritical = backupKw >= analysis.lifeCriticalKw

  if (backupKw <= 0) {
    problems.push({
      severity: analysis.lifeCriticalKw > 0 ? 'critical' : 'high',
      title: 'No backup power',
      detail:
        analysis.lifeCriticalKw > 0
          ? 'Someone in the household depends on powered equipment and there is no backup at all. This is the most urgent gap on this list.'
          : 'Nothing you have runs without the grid.',
    })
    return { coversRunning: false, coversSurge: false, coversLifeCritical: false, problems }
  }

  if (!coversLifeCritical && analysis.lifeCriticalKw > 0) {
    problems.push({
      severity: 'critical',
      title: 'Backup cannot carry life-critical equipment',
      detail: `Life-critical loads need ${analysis.lifeCriticalKw} kW and your backup provides ${backupKw} kW. Everything else is secondary to fixing this.`,
    })
  }

  if (!coversSurge) {
    const worst = analysis.perAppliance.find((a) => a.surgeKw === analysis.largestSurgeKw)
    problems.push({
      severity: 'high',
      title: 'Backup cannot start your largest motor',
      detail: `${worst?.spec.label ?? 'The largest load'} needs about ${analysis.largestSurgeKw} kW for a moment on startup and your backup provides ${backupKw} kW. It will trip rather than start. Running watts are not the number to size against.`,
    })
  }

  if (!coversRunning && coversLifeCritical) {
    problems.push({
      severity: 'elevated',
      title: 'Cannot run everything at once',
      detail: `Everything together draws ${analysis.peakRunningKw} kW against ${backupKw} kW available. Workable, but it means staging loads by hand rather than running the house normally.`,
    })
  }

  return { coversRunning, coversSurge, coversLifeCritical, problems }
}

/* ---------- Cross-resource dependency ---------- */

export type PowerDependency = {
  resource: 'water' | 'heat' | 'sanitation' | 'medical'
  detail: string
}

/**
 * Where losing power takes another resource with it.
 *
 * These cascades are the heart of household preparedness and the thing
 * checklists cannot express. A well-supplied household on a well with no
 * generator has no water, however many jugs are in the basement, once those
 * jugs run out.
 */
export function powerDependencies(entries: LoadEntry[], backupKw: number): PowerDependency[] {
  const deps: PowerDependency[] = []
  const active = entries.filter((e) => !e.excluded)
  const has = (id: string) => active.some((e) => e.applianceId === id && e.count > 0)

  if (has('well-pump')) {
    const pump = APPLIANCES_BY_ID['well-pump']
    const surgeKw = (pump.runningW * pump.surgeMultiplier) / 1000
    deps.push({
      resource: 'water',
      detail:
        backupKw >= surgeKw
          ? `Your well pump needs about ${surgeKw} kW to start and your backup covers it, so the well keeps producing. Fuel for the generator is therefore also a water supply.`
          : `Your well pump needs about ${surgeKw} kW to start and your backup provides ${backupKw} kW. Without power the well produces nothing — your entire water supply is whatever is stored, regardless of how deep the well is.`,
    })
  }

  if (has('sump-pump')) {
    const sump = APPLIANCES_BY_ID['sump-pump']
    const surgeKw = (sump.runningW * sump.surgeMultiplier) / 1000
    if (backupKw < surgeKw) {
      deps.push({
        resource: 'sanitation',
        detail: `Your sump pump needs about ${surgeKw} kW to start and cannot run on your backup. Storms cause the flooding and the outage together, which is precisely when it is needed.`,
      })
    }
  }

  if (has('medical-fridge')) {
    deps.push({
      resource: 'medical',
      detail:
        'Refrigerated medication depends on power. A cooler with frozen packs usually beats running a fridge from backup, and buys time measured in days rather than hours.',
    })
  }

  return deps
}

/* ---------- Helpers ---------- */

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

/** Hours a sealed appliance holds safe temperature without power. */
export const COLD_HOLD_HOURS = {
  fridge: 4,
  freezerFull: 48,
  freezerHalf: 24,
} as const
