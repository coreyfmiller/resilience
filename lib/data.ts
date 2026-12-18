/**
 * Domain content. Not user data.
 *
 * Everything that pretended to be a household's own figures has been removed:
 * HOUSEHOLD, PREPAREDNESS_RADAR, RESOURCE_ENDURANCE, PRIORITY_ACTIONS,
 * SCORE_HISTORY, PLAN_TASKS, PLAN_MILESTONES and SCENARIO_COMPARISON. Those
 * numbers are now computed from the user's own members and inventory by
 * lib/engine. What remains here is reference material that is the same for
 * everyone.
 */

import type { Severity } from './severity'

/* ---------- Scenarios ---------- */

export type ScenarioId =
  | 'grid'
  | 'food'
  | 'water'
  | 'telecom'
  | 'finance'
  | 'fuel'
  | 'winter'
  | 'ai'
  | 'cascade'

export const SCENARIOS: { id: ScenarioId; name: string; description: string; baseSeverity: Severity; affects: string[] }[] = [
  { id: 'grid', name: 'Electrical grid failure', description: 'Regional blackout, transmission loss', baseSeverity: 'high', affects: ['Electricity', 'Heating', 'Water', 'Comms'] },
  { id: 'food', name: 'Food distribution failure', description: 'Retail resupply halted', baseSeverity: 'elevated', affects: ['Food'] },
  { id: 'water', name: 'Water supply failure', description: 'Loss of municipal pressure', baseSeverity: 'high', affects: ['Water', 'Sanitation'] },
  { id: 'telecom', name: 'Telecommunications failure', description: 'Cellular & internet outage', baseSeverity: 'elevated', affects: ['Comms', 'Finance'] },
  { id: 'finance', name: 'Financial system failure', description: 'Card & ATM networks offline', baseSeverity: 'elevated', affects: ['Food', 'Fuel'] },
  { id: 'fuel', name: 'Fuel shortage', description: 'Gasoline & diesel rationing', baseSeverity: 'high', affects: ['Fuel', 'Transport', 'Electricity'] },
  { id: 'winter', name: 'Extreme winter weather', description: 'Prolonged cold, heavy snow', baseSeverity: 'high', affects: ['Heating', 'Electricity', 'Transport'] },
  { id: 'ai', name: 'AI-enabled infrastructure disruption', description: 'Coordinated automated cyberattack', baseSeverity: 'critical', affects: ['Electricity', 'Water', 'Comms', 'Finance'] },
  { id: 'cascade', name: 'Cascading infrastructure failure', description: 'Multi-sector interdependent collapse', baseSeverity: 'critical', affects: ['Electricity', 'Water', 'Food', 'Fuel', 'Comms', 'Heating'] },
]

/* ---------- Knowledge ---------- */

export const KNOWLEDGE = [
  { id: 'k1', title: 'Safe generator operation & CO prevention', category: 'Electricity', minutes: 6, level: 'Essential' },
  { id: 'k2', title: 'Storing and rotating 30 days of water', category: 'Water', minutes: 8, level: 'Essential' },
  { id: 'k3', title: 'Recognising AI-generated phishing and deepfake notices', category: 'Cyber', minutes: 5, level: 'Essential' },
  { id: 'k4', title: 'Heating a home safely during a prolonged outage', category: 'Heating', minutes: 10, level: 'Intermediate' },
  { id: 'k5', title: 'Building a rotating pantry without waste', category: 'Food', minutes: 12, level: 'Intermediate' },
  { id: 'k6', title: 'Emergency sanitation when water fails', category: 'Sanitation', minutes: 7, level: 'Essential' },
  { id: 'k7', title: 'Medication continuity planning for seniors', category: 'Medical', minutes: 6, level: 'Essential' },
  { id: 'k8', title: 'Understanding infrastructure interdependencies', category: 'Infrastructure', minutes: 14, level: 'Advanced' },
  { id: 'k9', title: 'Sizing a home battery and solar system', category: 'Electricity', minutes: 15, level: 'Advanced' },
]
