import {
  Bus,
  Cpu,
  Droplets,
  Fuel,
  HeartPulse,
  Landmark,
  Pill,
  RadioTower,
  ShoppingCart,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Severity } from './severity'

/* ---------- Alerts ---------- */

export type Alert = { id: string; title: string; region: string; time: string; severity: Severity; issuer: string; detail: string }

export const ALERTS: Alert[] = [
  {
    id: 'AL-2291',
    title: 'Winter storm warning — 40–55 cm snowfall',
    region: 'Halifax & Eastern Shore',
    time: '14 min ago',
    severity: 'high',
    issuer: 'Environment Canada (sim.)',
    detail: 'Heavy snow with wind gusts to 90 km/h expected from Tuesday 18:00 through Thursday morning. Widespread outages likely.',
  },
  {
    id: 'AL-2288',
    title: 'Planned load shedding — feeder rotation',
    region: 'Dartmouth / Cole Harbour',
    time: '1 hr ago',
    severity: 'elevated',
    issuer: 'Regional utility (sim.)',
    detail: 'Rolling 2-hour outages possible between 17:00–21:00 to protect transmission capacity during peak demand.',
  },
  {
    id: 'AL-2284',
    title: 'Boil water advisory',
    region: 'Bedford West',
    time: '3 hr ago',
    severity: 'elevated',
    issuer: 'Municipal water authority (sim.)',
    detail: 'Pressure loss following main break. Boil water for one minute before consumption until further notice.',
  },
  {
    id: 'AL-2279',
    title: 'Fuel delivery delays — Hwy 104 closure',
    region: 'Northern Nova Scotia',
    time: '6 hr ago',
    severity: 'high',
    issuer: 'Provincial EMO (sim.)',
    detail: 'Tanker resupply to 14 retail stations delayed 36–48 hours. Limit non-essential fuel purchases.',
  },
]

/* ---------- Infrastructure ---------- */

export type InfraSector = {
  id: string
  name: string
  icon: LucideIcon
  severity: Severity
  status: string
  metric: string
  metricLabel: string
  trend: number[]
  dependsOn: string[]
}

export const INFRASTRUCTURE: InfraSector[] = [
  { id: 'grid', name: 'Electrical Grid', icon: Zap, severity: 'high', status: '18,400 customers without power; demand at 94% of capacity.', metric: '94%', metricLabel: 'Load', trend: [71, 74, 78, 80, 86, 89, 94], dependsOn: ['fuel', 'telecom', 'cyber'] },
  { id: 'food', name: 'Food Distribution', icon: ShoppingCart, severity: 'elevated', status: 'Regional DC operating; 2 of 9 inbound lanes delayed by weather.', metric: '2.6d', metricLabel: 'Retail stock', trend: [3.4, 3.3, 3.1, 3.0, 2.9, 2.8, 2.6], dependsOn: ['transport', 'fuel', 'finance', 'grid'] },
  { id: 'water', name: 'Water & Sanitation', icon: Droplets, severity: 'elevated', status: 'Boil water advisory in Bedford West; reservoirs at 81%.', metric: '81%', metricLabel: 'Reservoir', trend: [86, 85, 85, 84, 83, 82, 81], dependsOn: ['grid', 'cyber'] },
  { id: 'telecom', name: 'Telecommunications', icon: RadioTower, severity: 'normal', status: 'Cellular and fibre nominal. 6 towers on battery backup.', metric: '99.2%', metricLabel: 'Uptime', trend: [99.8, 99.8, 99.7, 99.6, 99.5, 99.4, 99.2], dependsOn: ['grid'] },
  { id: 'finance', name: 'Financial Services', icon: Landmark, severity: 'normal', status: 'Interac and card networks operational. ATM cash levels normal.', metric: '100%', metricLabel: 'Payments', trend: [100, 100, 100, 100, 100, 100, 100], dependsOn: ['telecom', 'grid', 'cyber'] },
  { id: 'fuel', name: 'Fuel Distribution', icon: Fuel, severity: 'high', status: 'Hwy 104 closure delaying tanker resupply to northern stations.', metric: '41%', metricLabel: 'Station supply', trend: [78, 72, 66, 60, 54, 48, 41], dependsOn: ['transport'] },
  { id: 'pharma', name: 'Pharmaceutical Supply', icon: Pill, severity: 'elevated', status: 'Two common antibiotics on national shortage watch list.', metric: '12', metricLabel: 'Shortages', trend: [7, 8, 8, 9, 10, 11, 12], dependsOn: ['transport', 'finance'] },
  { id: 'transport', name: 'Transportation', icon: Bus, severity: 'high', status: 'Hwy 104 closed at Cobequid Pass. Ferry crossings suspended.', metric: '3', metricLabel: 'Closures', trend: [0, 0, 1, 1, 2, 2, 3], dependsOn: ['fuel'] },
  { id: 'health', name: 'Healthcare', icon: HeartPulse, severity: 'elevated', status: 'ED occupancy 128%. Elective procedures deferred at QEII.', metric: '128%', metricLabel: 'ED load', trend: [104, 108, 112, 116, 119, 124, 128], dependsOn: ['grid', 'water', 'pharma', 'telecom'] },
  { id: 'cyber', name: 'Cybersecurity', icon: Cpu, severity: 'critical', status: 'Active AI-assisted phishing campaign targeting utility operators.', metric: '9', metricLabel: 'Active IOCs', trend: [2, 2, 3, 4, 5, 7, 9], dependsOn: [] },
]

/* ---------- Threat intelligence ---------- */

export type ThreatCategory = 'Severe Weather' | 'Electrical' | 'Cyber' | 'Food Supply' | 'Fuel Supply' | 'Telecom' | 'Water' | 'Health'

export type Threat = {
  id: string
  title: string
  category: ThreatCategory
  severity: Severity
  region: string
  province: 'NS' | 'NB' | 'PE' | 'NL'
  time: string
  timestamp: string
  confidence: number
  source: string
  sourceType: 'Government' | 'Utility' | 'OSINT' | 'Sensor' | 'Partner'
  summary: string
  affected: string[]
  aiRelated?: boolean
  status: 'Active' | 'Monitoring' | 'Resolved'
}

export const THREATS: Threat[] = [
  { id: 'TI-40871', title: 'Nor’easter intensifying ahead of forecast track', category: 'Severe Weather', severity: 'high', region: 'Halifax & Eastern Shore', province: 'NS', time: '12m', timestamp: '2026-12-16 09:42 AST', confidence: 92, source: 'ECCC Model Ensemble', sourceType: 'Government', summary: 'Central pressure forecast now 968 hPa. Snowfall accumulation revised upward to 40–55 cm with blowing snow and coastal storm surge.', affected: ['grid', 'transport', 'food'], status: 'Active' },
  { id: 'TI-40869', title: 'AI-generated voice phishing targeting utility control room staff', category: 'Cyber', severity: 'critical', region: 'Atlantic Region', province: 'NS', time: '38m', timestamp: '2026-12-16 09:16 AST', confidence: 84, source: 'CCCS Partner Bulletin', sourceType: 'Partner', summary: 'Synthetic voice calls impersonating senior engineers requested remote access credentials. Two attempts reported at regional operators.', affected: ['cyber', 'grid', 'water'], aiRelated: true, status: 'Active' },
  { id: 'TI-40866', title: 'Feeder outage cluster — Dartmouth East', category: 'Electrical', severity: 'high', region: 'Dartmouth', province: 'NS', time: '1h', timestamp: '2026-12-16 08:51 AST', confidence: 98, source: 'Utility Outage Map', sourceType: 'Utility', summary: '11,200 customers affected following substation transformer fault. Estimated restoration 18:00.', affected: ['grid', 'telecom'], status: 'Active' },
  { id: 'TI-40862', title: 'Diesel tanker resupply delayed by highway closure', category: 'Fuel Supply', severity: 'high', region: 'Cumberland County', province: 'NS', time: '2h', timestamp: '2026-12-16 07:40 AST', confidence: 88, source: 'Provincial EMO', sourceType: 'Government', summary: 'Hwy 104 closure at Cobequid Pass delaying 22 tanker loads. Retail stations reporting 30–45% inventory.', affected: ['fuel', 'transport'], status: 'Active' },
  { id: 'TI-40859', title: 'Grocery DC inbound delays — two refrigerated lanes', category: 'Food Supply', severity: 'elevated', region: 'Moncton', province: 'NB', time: '3h', timestamp: '2026-12-16 06:55 AST', confidence: 76, source: 'Retail Partner Feed', sourceType: 'Partner', summary: 'Produce and dairy deliveries delayed 24 hours. Shelf availability expected to drop to 82% by Thursday.', affected: ['food', 'transport'], status: 'Monitoring' },
  { id: 'TI-40855', title: 'Fibre backbone degradation — Trans-Canada route', category: 'Telecom', severity: 'elevated', region: 'Saint John', province: 'NB', time: '4h', timestamp: '2026-12-16 05:48 AST', confidence: 71, source: 'Network Telemetry', sourceType: 'Sensor', summary: 'Packet loss of 3–6% on primary inter-provincial route. Traffic rerouted via secondary path.', affected: ['telecom', 'finance'], status: 'Monitoring' },
  { id: 'TI-40851', title: 'LLM-assisted reconnaissance of SCADA exposure', category: 'Cyber', severity: 'high', region: 'Atlantic Region', province: 'NB', time: '5h', timestamp: '2026-12-16 04:30 AST', confidence: 68, source: 'Honeynet Sensors', sourceType: 'Sensor', summary: 'Automated scanning with adaptive payloads consistent with AI agent tooling. 340 unique probes against ICS ports.', affected: ['cyber', 'water', 'grid'], aiRelated: true, status: 'Active' },
  { id: 'TI-40847', title: 'Freezing rain accretion on transmission corridor', category: 'Severe Weather', severity: 'elevated', region: 'Annapolis Valley', province: 'NS', time: '6h', timestamp: '2026-12-16 03:12 AST', confidence: 81, source: 'ECCC Model Ensemble', sourceType: 'Government', summary: '10–15 mm ice accretion forecast along 138 kV corridor. Line galloping risk elevated.', affected: ['grid'], status: 'Monitoring' },
  { id: 'TI-40842', title: 'Boil water advisory after main break', category: 'Water', severity: 'elevated', region: 'Bedford West', province: 'NS', time: '7h', timestamp: '2026-12-16 02:40 AST', confidence: 99, source: 'Halifax Water', sourceType: 'Utility', summary: 'Pressure loss affecting ~3,400 households. Repair crews on site; advisory expected to last 48 hours.', affected: ['water'], status: 'Active' },
  { id: 'TI-40838', title: 'Deepfake outage notices circulating on social media', category: 'Cyber', severity: 'elevated', region: 'Prince Edward Island', province: 'PE', time: '9h', timestamp: '2026-12-16 00:58 AST', confidence: 74, source: 'OSINT Monitor', sourceType: 'OSINT', summary: 'AI-generated utility notices directing residents to fraudulent payment portals. 1,800 shares in 6 hours.', affected: ['cyber', 'finance'], aiRelated: true, status: 'Monitoring' },
  { id: 'TI-40833', title: 'Antibiotic shortage expanded to amoxicillin suspension', category: 'Health', severity: 'elevated', region: 'Atlantic Region', province: 'NL', time: '11h', timestamp: '2026-12-15 22:35 AST', confidence: 90, source: 'Health Canada Shortage DB', sourceType: 'Government', summary: 'Supply expected to recover in 6–8 weeks. Pharmacists authorised to substitute formulations.', affected: ['pharma', 'health'], status: 'Monitoring' },
  { id: 'TI-40829', title: 'Ferry service suspended — high winds', category: 'Severe Weather', severity: 'high', region: 'Cabot Strait', province: 'NL', time: '13h', timestamp: '2026-12-15 20:10 AST', confidence: 95, source: 'Marine Atlantic', sourceType: 'Partner', summary: 'All crossings cancelled for 36 hours. Freight backlog estimated at 280 trailers to Newfoundland.', affected: ['transport', 'food', 'fuel'], status: 'Active' },
  { id: 'TI-40820', title: 'Propane supply tightening ahead of cold snap', category: 'Fuel Supply', severity: 'elevated', region: 'Charlottetown', province: 'PE', time: '18h', timestamp: '2026-12-15 15:22 AST', confidence: 66, source: 'Distributor Survey', sourceType: 'Partner', summary: 'Distributors reporting 5–7 day delivery windows. Demand up 31% week over week.', affected: ['fuel'], status: 'Monitoring' },
  { id: 'TI-40812', title: 'Cell tower battery reserves depleting', category: 'Telecom', severity: 'normal', region: 'Cape Breton', province: 'NS', time: '1d', timestamp: '2026-12-15 09:04 AST', confidence: 83, source: 'Carrier NOC', sourceType: 'Partner', summary: 'Six towers operating on battery with ~6 hours remaining. Generator deployment underway.', affected: ['telecom'], status: 'Resolved' },
]

export const THREAT_CATEGORIES: ThreatCategory[] = ['Severe Weather', 'Electrical', 'Cyber', 'Food Supply', 'Fuel Supply', 'Telecom', 'Water', 'Health']

export const THREAT_TIMELINE = [
  { day: 'Dec 3', weather: 2, electrical: 1, cyber: 2, supply: 1 },
  { day: 'Dec 4', weather: 1, electrical: 1, cyber: 3, supply: 1 },
  { day: 'Dec 5', weather: 3, electrical: 2, cyber: 2, supply: 2 },
  { day: 'Dec 6', weather: 2, electrical: 2, cyber: 4, supply: 1 },
  { day: 'Dec 7', weather: 1, electrical: 1, cyber: 3, supply: 2 },
  { day: 'Dec 8', weather: 2, electrical: 3, cyber: 5, supply: 2 },
  { day: 'Dec 9', weather: 4, electrical: 3, cyber: 4, supply: 3 },
  { day: 'Dec 10', weather: 3, electrical: 2, cyber: 6, supply: 3 },
  { day: 'Dec 11', weather: 2, electrical: 4, cyber: 5, supply: 2 },
  { day: 'Dec 12', weather: 5, electrical: 4, cyber: 7, supply: 4 },
  { day: 'Dec 13', weather: 4, electrical: 5, cyber: 6, supply: 4 },
  { day: 'Dec 14', weather: 6, electrical: 5, cyber: 8, supply: 5 },
  { day: 'Dec 15', weather: 7, electrical: 6, cyber: 9, supply: 6 },
  { day: 'Dec 16', weather: 8, electrical: 7, cyber: 9, supply: 7 },
]

/* ---------- Map ---------- */

export type MapZone = {
  id: string
  label: string
  type: 'weather' | 'outage' | 'infrastructure'
  severity: Severity
  lat: number
  lng: number
  radiusKm: number
  detail: string
}

export const MAP_ZONES: MapZone[] = [
  { id: 'z1', label: 'Winter storm warning', type: 'weather', severity: 'high', lat: 44.75, lng: -63.2, radiusKm: 85, detail: '40–55 cm snow, gusts 90 km/h' },
  { id: 'z2', label: 'Freezing rain advisory', type: 'weather', severity: 'elevated', lat: 44.95, lng: -64.9, radiusKm: 60, detail: '10–15 mm ice accretion' },
  { id: 'z3', label: 'High wind warning', type: 'weather', severity: 'high', lat: 47.4, lng: -59.8, radiusKm: 95, detail: 'Gusts 110 km/h, ferries suspended' },
  { id: 'z4', label: 'Snowfall watch', type: 'weather', severity: 'elevated', lat: 46.1, lng: -64.8, radiusKm: 70, detail: '15–25 cm expected' },
  { id: 'z5', label: 'Outage cluster — Dartmouth East', type: 'outage', severity: 'high', lat: 44.68, lng: -63.5, radiusKm: 12, detail: '11,200 customers' },
  { id: 'z6', label: 'Outage — Sackville', type: 'outage', severity: 'elevated', lat: 44.77, lng: -63.69, radiusKm: 8, detail: '3,900 customers' },
  { id: 'z7', label: 'Outage — Sydney', type: 'outage', severity: 'elevated', lat: 46.14, lng: -60.19, radiusKm: 10, detail: '2,100 customers' },
  { id: 'z8', label: 'Outage — Kentville', type: 'outage', severity: 'normal', lat: 45.08, lng: -64.5, radiusKm: 6, detail: '1,200 customers, restoring' },
  { id: 'z9', label: 'Hwy 104 closure', type: 'infrastructure', severity: 'high', lat: 45.48, lng: -63.75, radiusKm: 9, detail: 'Cobequid Pass closed' },
  { id: 'z10', label: 'Boil water advisory', type: 'infrastructure', severity: 'elevated', lat: 44.72, lng: -63.69, radiusKm: 5, detail: 'Bedford West, 3,400 homes' },
  { id: 'z11', label: 'Fibre degradation', type: 'infrastructure', severity: 'elevated', lat: 45.27, lng: -66.06, radiusKm: 10, detail: '3–6% packet loss' },
  { id: 'z12', label: 'Substation fault', type: 'infrastructure', severity: 'critical', lat: 44.66, lng: -63.47, radiusKm: 4, detail: 'Transformer failure' },
  { id: 'z13', label: 'Propane supply tightening', type: 'infrastructure', severity: 'elevated', lat: 46.24, lng: -63.13, radiusKm: 12, detail: '5–7 day delivery window' },
]

export const REGION_RISK = [
  { region: 'Halifax Regional Municipality', province: 'NS', severity: 'high' as Severity, score: 72, drivers: 'Storm, outages, water advisory' },
  { region: 'Cumberland County', province: 'NS', severity: 'high' as Severity, score: 68, drivers: 'Fuel supply, highway closure' },
  { region: 'Cape Breton', province: 'NS', severity: 'elevated' as Severity, score: 58, drivers: 'Wind, ferry suspension' },
  { region: 'Annapolis Valley', province: 'NS', severity: 'elevated' as Severity, score: 54, drivers: 'Freezing rain' },
  { region: 'Moncton', province: 'NB', severity: 'elevated' as Severity, score: 49, drivers: 'Food distribution delays' },
  { region: 'Saint John', province: 'NB', severity: 'elevated' as Severity, score: 44, drivers: 'Telecom degradation' },
  { region: 'Charlottetown', province: 'PE', severity: 'elevated' as Severity, score: 46, drivers: 'Propane supply, misinformation' },
  { region: "St. John's", province: 'NL', severity: 'normal' as Severity, score: 31, drivers: 'Freight backlog (watch)' },
]

/* ---------- Household ---------- */

export const HOUSEHOLD = {
  name: 'MacLeod Household',
  location: 'Halifax, NS',
  members: 4,
  composition: '2 adults · 1 child (9) · 1 senior (74)',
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
  { id: 'pa4', title: 'Refill senior’s prescriptions to 30 days', detail: 'Blood pressure medication supply at 12 days. Pharmacy access may be disrupted.', severity: 'high', impact: '+18 days medical', cost: '$35', area: 'Medical' },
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
  { id: 'INV-008', name: 'Gasoline (stabilised)', category: 'Fuel', quantity: 20, unit: 'L', target: 60, location: 'Shed — jerry cans', expires: '2027-08-01', daysCovered: 2, lastChecked: '2026-11-10' },
  { id: 'INV-009', name: 'Propane cylinders (20 lb)', category: 'Fuel', quantity: 3, unit: 'tanks', target: 4, location: 'Shed exterior', expires: null, daysCovered: 12, lastChecked: '2026-11-10' },
  { id: 'INV-010', name: 'Firewood (seasoned)', category: 'Heating', quantity: 1.5, unit: 'cords', target: 2, location: 'Wood shed', expires: null, daysCovered: 38, lastChecked: '2026-11-02' },
  { id: 'INV-011', name: 'Kerosene heater fuel', category: 'Heating', quantity: 10, unit: 'L', target: 20, location: 'Shed', expires: '2028-01-01', daysCovered: 4, lastChecked: '2026-11-02' },
  { id: 'INV-012', name: 'Portable generator 3,500 W', category: 'Power', quantity: 1, unit: 'unit', target: 1, location: 'Garage', expires: null, daysCovered: 0, lastChecked: '2026-09-13', notes: 'Last load test 94 days ago.' },
  { id: 'INV-013', name: 'LiFePO4 power station 1 kWh', category: 'Power', quantity: 1, unit: 'unit', target: 2, location: 'Office', expires: null, daysCovered: 1, lastChecked: '2026-12-05' },
  { id: 'INV-014', name: 'AA / AAA batteries', category: 'Power', quantity: 36, unit: 'cells', target: 48, location: 'Kitchen drawer', expires: '2034-01-01', daysCovered: 14, lastChecked: '2026-12-05' },
  { id: 'INV-015', name: 'Prescription — amlodipine 5 mg', category: 'Medical', quantity: 12, unit: 'days', target: 30, location: 'Medicine cabinet', expires: '2027-04-01', daysCovered: 12, lastChecked: '2026-12-10' },
  { id: 'INV-016', name: 'First aid kit (comprehensive)', category: 'Medical', quantity: 1, unit: 'kit', target: 1, location: 'Hall closet', expires: '2027-02-01', daysCovered: 30, lastChecked: '2026-08-30' },
  { id: 'INV-017', name: 'N95 respirators', category: 'Medical', quantity: 20, unit: 'masks', target: 40, location: 'Hall closet', expires: '2026-12-31', daysCovered: 5, lastChecked: '2026-08-30' },
  { id: 'INV-018', name: 'Hand-crank weather radio', category: 'Equipment', quantity: 0, unit: 'unit', target: 1, location: '—', expires: null, daysCovered: 0, lastChecked: '—' },
  { id: 'INV-019', name: 'LED headlamps', category: 'Equipment', quantity: 4, unit: 'units', target: 4, location: 'Go-bag', expires: null, daysCovered: 30, lastChecked: '2026-12-05' },
  { id: 'INV-020', name: 'Heavy-duty waste bags', category: 'Equipment', quantity: 0, unit: 'bags', target: 60, location: '—', expires: null, daysCovered: 0, lastChecked: '—' },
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
  { id: 'T-01', title: 'Purchase 8 × 4 L water jugs', area: 'Water', priority: 'critical', cost: 45, status: 'todo', milestone: '7-day self-sufficiency', due: 'Dec 18', owner: 'Dana' },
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
