/**
 * Static household fixtures.
 *
 * Being replaced by the engine in lib/engine. The figures that look like
 * output - RESOURCE_ENDURANCE, PREPAREDNESS_RADAR, each item's daysCovered -
 * are hand-written constants, not derived from household size or stock on
 * hand, and are known to be optimistic. Treat them as placeholders.
 *
 * The threat intelligence, infrastructure, alert and map fixtures were removed
 * when the product settled on being a prepping system rather than an alerting
 * system. Recover them from git history if ever needed.
 */

import type { Severity } from './severity'

/* ---------- Household ---------- */

export const HOUSEHOLD = {
  name: 'MacLeod Household',
  location: 'Halifax, NS',
  members: 4,
  composition: '2 adults Â· 1 child (9) Â· 1 senior (74)',
  pets: '1 dog',
  dwelling: 'Detached, electric baseboard + wood stove',
  score: 68,
  endurance: 8,
  target: 30,
}

export const PREPAREDNESS_RADAR = [
  { area: 'Food', score: 78, target: 90 },
  { area: 'Water', score: 52, target: 90 },
  { area: 'Electricity', score: 61, target: 85 },
  { area: 'Heating', score: 84, target: 90 },
  { area: 'Sanitation', score: 45, target: 80 },
  { area: 'Medical', score: 70, target: 85 },
  { area: 'Comms', score: 58, target: 80 },
  { area: 'Transport', score: 66, target: 75 },
]

export const RESOURCE_ENDURANCE = [
  { resource: 'Food', days: 21 },
  { resource: 'Heating', days: 18 },
  { resource: 'Medical', days: 14 },
  { resource: 'Fuel', days: 11 },
  { resource: 'Comms', days: 9 },
  { resource: 'Power', days: 6 },
  { resource: 'Water', days: 5 },
  { resource: 'Sanitation', days: 4 },
]

export type PriorityAction = {
  id: string
  title: string
  detail: string
  severity: Severity
  impact: string
  cost: string
  area: string
}

export const PRIORITY_ACTIONS: PriorityAction[] = [
  { id: 'pa1', title: 'Increase stored water to 120 L', detail: 'Current 60 L covers 5 days for 4 people + dog. Storm may disrupt municipal pressure.', severity: 'critical', impact: '+9 days water', cost: '$85', area: 'Water' },
  { id: 'pa2', title: 'Add sanitation supplies', detail: 'No waste bags, bucket toilet or disinfectant reserve on hand for a water outage.', severity: 'critical', impact: '+10 days sanitation', cost: '$60', area: 'Sanitation' },
  { id: 'pa3', title: 'Test generator & add 20 L stabilised fuel', detail: 'Generator untested for 94 days. Fuel reserve limits runtime to ~19 hours.', severity: 'high', impact: '+3 days power', cost: '$140', area: 'Electricity' },
  { id: 'pa4', title: 'Refill seniorâ€™s prescriptions to 30 days', detail: 'Blood pressure medication supply at 12 days. Pharmacy access may be disrupted.', severity: 'high', impact: '+18 days medical', cost: '$35', area: 'Medical' },
  { id: 'pa5', title: 'Acquire hand-crank / weather radio', detail: 'No off-grid emergency broadcast receiver if cellular networks degrade.', severity: 'elevated', impact: 'Comms resilience', cost: '$55', area: 'Comms' },
]

export const PREPAREDNESS_TARGETS = [
  { value: '72h', label: '72 hours', days: 3 },
  { value: '7d', label: '7 days', days: 7 },
  { value: '30d', label: '30 days', days: 30 },
  { value: '90d', label: '90 days', days: 90 },
  { value: '365d', label: '365 days', days: 365 },
] as const

export const SCORE_HISTORY = [
  { month: 'Jul', score: 41 },
  { month: 'Aug', score: 47 },
  { month: 'Sep', score: 52 },
  { month: 'Oct', score: 58 },
  { month: 'Nov', score: 63 },
  { month: 'Dec', score: 68 },
]

/* ---------- Inventory ---------- */

export type InventoryCategory = 'Food' | 'Water' | 'Fuel' | 'Power' | 'Heating' | 'Medical' | 'Equipment'

export type InventoryItem = {
  id: string
  name: string
  category: InventoryCategory
  quantity: number
  unit: string
  target: number
  location: string
  expires: string | null
  daysCovered: number
  lastChecked: string
  notes?: string
}

export const INVENTORY: InventoryItem[] = [
  { id: 'INV-001', name: 'Bottled water (4 L jugs)', category: 'Water', quantity: 15, unit: 'jugs', target: 30, location: 'Basement shelf A', expires: '2028-03-01', daysCovered: 5, lastChecked: '2026-11-28' },
  { id: 'INV-002', name: 'Water purification tablets', category: 'Water', quantity: 50, unit: 'tabs', target: 100, location: 'Go-bag', expires: '2029-06-01', daysCovered: 12, lastChecked: '2026-10-14' },
  { id: 'INV-003', name: 'Canned vegetables & legumes', category: 'Food', quantity: 64, unit: 'cans', target: 80, location: 'Pantry', expires: '2028-09-01', daysCovered: 16, lastChecked: '2026-12-01' },
  { id: 'INV-004', name: 'Rice (long-grain)', category: 'Food', quantity: 18, unit: 'kg', target: 20, location: 'Pantry bins', expires: '2030-01-01', daysCovered: 24, lastChecked: '2026-12-01' },
  { id: 'INV-005', name: 'Freeze-dried meals', category: 'Food', quantity: 24, unit: 'pouches', target: 48, location: 'Basement shelf B', expires: '2047-05-01', daysCovered: 6, lastChecked: '2026-09-22' },
  { id: 'INV-006', name: 'Peanut butter', category: 'Food', quantity: 4, unit: 'jars', target: 6, location: 'Pantry', expires: '2027-01-12', daysCovered: 8, lastChecked: '2026-12-01', notes: 'Rotate into daily use before Jan.' },
  { id: 'INV-007', name: 'Infant formula / child snacks', category: 'Food', quantity: 12, unit: 'packs', target: 20, location: 'Pantry', expires: '2026-12-29', daysCovered: 7, lastChecked: '2026-12-01' },
  { id: 'INV-008', name: 'Gasoline (stabilised)', category: 'Fuel', quantity: 20, unit: 'L', target: 60, location: 'Shed â€” jerry cans', expires: '2027-08-01', daysCovered: 2, lastChecked: '2026-11-10' },
  { id: 'INV-009', name: 'Propane cylinders (20 lb)', category: 'Fuel', quantity: 3, unit: 'tanks', target: 4, location: 'Shed exterior', expires: null, daysCovered: 12, lastChecked: '2026-11-10' },
  { id: 'INV-010', name: 'Firewood (seasoned)', category: 'Heating', quantity: 1.5, unit: 'cords', target: 2, location: 'Wood shed', expires: null, daysCovered: 38, lastChecked: '2026-11-02' },
  { id: 'INV-011', name: 'Kerosene heater fuel', category: 'Heating', quantity: 10, unit: 'L', target: 20, location: 'Shed', expires: '2028-01-01', daysCovered: 4, lastChecked: '2026-11-02' },
  { id: 'INV-012', name: 'Portable generator 3,500 W', category: 'Power', quantity: 1, unit: 'unit', target: 1, location: 'Garage', expires: null, daysCovered: 0, lastChecked: '2026-09-13', notes: 'Last load test 94 days ago.' },
  { id: 'INV-013', name: 'LiFePO4 power station 1 kWh', category: 'Power', quantity: 1, unit: 'unit', target: 2, location: 'Office', expires: null, daysCovered: 1, lastChecked: '2026-12-05' },
  { id: 'INV-014', name: 'AA / AAA batteries', category: 'Power', quantity: 36, unit: 'cells', target: 48, location: 'Kitchen drawer', expires: '2034-01-01', daysCovered: 14, lastChecked: '2026-12-05' },
  { id: 'INV-015', name: 'Prescription â€” amlodipine 5 mg', category: 'Medical', quantity: 12, unit: 'days', target: 30, location: 'Medicine cabinet', expires: '2027-04-01', daysCovered: 12, lastChecked: '2026-12-10' },
  { id: 'INV-016', name: 'First aid kit (comprehensive)', category: 'Medical', quantity: 1, unit: 'kit', target: 1, location: 'Hall closet', expires: '2027-02-01', daysCovered: 30, lastChecked: '2026-08-30' },
  { id: 'INV-017', name: 'N95 respirators', category: 'Medical', quantity: 20, unit: 'masks', target: 40, location: 'Hall closet', expires: '2026-12-31', daysCovered: 5, lastChecked: '2026-08-30' },
  { id: 'INV-018', name: 'Hand-crank weather radio', category: 'Equipment', quantity: 0, unit: 'unit', target: 1, location: 'â€”', expires: null, daysCovered: 0, lastChecked: 'â€”' },
  { id: 'INV-019', name: 'LED headlamps', category: 'Equipment', quantity: 4, unit: 'units', target: 4, location: 'Go-bag', expires: null, daysCovered: 30, lastChecked: '2026-12-05' },
  { id: 'INV-020', name: 'Heavy-duty waste bags', category: 'Equipment', quantity: 0, unit: 'bags', target: 60, location: 'â€”', expires: null, daysCovered: 0, lastChecked: 'â€”' },
  { id: 'INV-021', name: 'Carbon monoxide detector (battery)', category: 'Equipment', quantity: 2, unit: 'units', target: 3, location: 'Main + basement', expires: '2031-05-01', daysCovered: 30, lastChecked: '2026-12-05' },
]

export const INVENTORY_CATEGORIES: InventoryCategory[] = ['Food', 'Water', 'Fuel', 'Power', 'Heating', 'Medical', 'Equipment']

/* ---------- Plans ---------- */

export type PlanStatus = 'todo' | 'in-progress' | 'done'

export type PlanTask = {
  id: string
  title: string
  area: string
  priority: Severity
  cost: number
  status: PlanStatus
  milestone: string
  due: string
  owner: string
}

export const PLAN_MILESTONES = [
  { id: 'm1', name: '72-hour baseline', target: '72h', progress: 100, due: 'Complete' },
  { id: 'm2', name: '7-day self-sufficiency', target: '7d', progress: 74, due: 'Dec 22' },
  { id: 'm3', name: '30-day household resilience', target: '30d', progress: 38, due: 'Feb 15' },
  { id: 'm4', name: '90-day extended outage', target: '90d', progress: 9, due: 'Jun 30' },
]

export const PLAN_TASKS: PlanTask[] = [
  { id: 'T-01', title: 'Purchase 8 Ã— 4 L water jugs', area: 'Water', priority: 'critical', cost: 45, status: 'todo', milestone: '7-day self-sufficiency', due: 'Dec 18', owner: 'Dana' },
  { id: 'T-02', title: 'Assemble bucket toilet & sanitation kit', area: 'Sanitation', priority: 'critical', cost: 60, status: 'todo', milestone: '7-day self-sufficiency', due: 'Dec 18', owner: 'Ian' },
  { id: 'T-03', title: 'Load-test generator under 2 kW', area: 'Electricity', priority: 'high', cost: 0, status: 'in-progress', milestone: '7-day self-sufficiency', due: 'Dec 17', owner: 'Ian' },
  { id: 'T-04', title: 'Buy 40 L additional stabilised gasoline', area: 'Fuel', priority: 'high', cost: 95, status: 'todo', milestone: '7-day self-sufficiency', due: 'Dec 19', owner: 'Ian' },
  { id: 'T-05', title: 'Refill prescriptions to 30-day supply', area: 'Medical', priority: 'high', cost: 35, status: 'in-progress', milestone: '7-day self-sufficiency', due: 'Dec 17', owner: 'Dana' },
  { id: 'T-06', title: 'Buy hand-crank weather radio', area: 'Comms', priority: 'elevated', cost: 55, status: 'todo', milestone: '7-day self-sufficiency', due: 'Dec 20', owner: 'Dana' },
  { id: 'T-07', title: 'Write family communication plan', area: 'Comms', priority: 'elevated', cost: 0, status: 'done', milestone: '72-hour baseline', due: 'Nov 30', owner: 'Dana' },
  { id: 'T-08', title: 'Assemble go-bags for 4 members', area: 'Equipment', priority: 'elevated', cost: 180, status: 'done', milestone: '72-hour baseline', due: 'Nov 22', owner: 'Ian' },
  { id: 'T-09', title: 'Install transfer switch for furnace circuit', area: 'Electricity', priority: 'elevated', cost: 650, status: 'todo', milestone: '30-day household resilience', due: 'Jan 20', owner: 'Electrician' },
  { id: 'T-10', title: 'Add 0.5 cord seasoned firewood', area: 'Heating', priority: 'normal', cost: 190, status: 'todo', milestone: '30-day household resilience', due: 'Jan 10', owner: 'Ian' },
  { id: 'T-11', title: 'Build 30-day rotating pantry', area: 'Food', priority: 'elevated', cost: 420, status: 'in-progress', milestone: '30-day household resilience', due: 'Feb 01', owner: 'Dana' },
  { id: 'T-12', title: 'Install 200 L rain barrel + filter', area: 'Water', priority: 'normal', cost: 310, status: 'todo', milestone: '30-day household resilience', due: 'Mar 15', owner: 'Ian' },
  { id: 'T-13', title: 'Second 1 kWh battery + 200 W solar panel', area: 'Electricity', priority: 'normal', cost: 980, status: 'todo', milestone: '90-day extended outage', due: 'Apr 30', owner: 'Ian' },
  { id: 'T-14', title: 'Replace expiring N95 respirators', area: 'Medical', priority: 'elevated', cost: 40, status: 'done', milestone: '72-hour baseline', due: 'Dec 01', owner: 'Dana' },
]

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

export const SCENARIO_COMPARISON = [
  { resource: 'Food', d7: 100, d30: 70, d90: 23 },
  { resource: 'Water', d7: 71, d30: 17, d90: 6 },
  { resource: 'Power', d7: 86, d30: 20, d90: 7 },
  { resource: 'Heating', d7: 100, d30: 60, d90: 20 },
  { resource: 'Medical', d7: 100, d30: 47, d90: 16 },
  { resource: 'Fuel', d7: 100, d30: 37, d90: 12 },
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
