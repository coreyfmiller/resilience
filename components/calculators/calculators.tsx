'use client'

import { useState, type ReactNode } from 'react'
import { Droplets, Flame, Utensils, Zap } from 'lucide-react'
import { Panel } from '@/components/riq/primitives'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'

function Field({ id, label, value, unit, min, max, step = 1, onChange }: { id: string; label: string; value: number; unit: string; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-xs">{label}</Label>
        <span className="font-mono text-xs tabular">
          {value} {unit}
        </span>
      </div>
      <Slider id={id} min={min} max={max} step={step} value={[value]} onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : (v as number))} />
    </div>
  )
}

function Result({ items }: { items: { label: string; value: string; strong?: boolean }[] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col gap-0.5 bg-surface p-3">
          <dt className="text-[10px] text-muted-foreground">{i.label}</dt>
          <dd className={i.strong ? 'font-mono text-lg font-semibold text-primary tabular' : 'font-mono text-sm tabular'}>{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Calc({ title, icon, description, children }: { title: string; icon: ReactNode; description: string; children: ReactNode }) {
  return (
    <Panel title={title} description={description} actions={<span className="text-muted-foreground">{icon}</span>}>
      {children}
    </Panel>
  )
}

export function Calculators() {
  const [wPeople, setWPeople] = useState(4)
  const [wDays, setWDays] = useState(30)
  const [wPets, setWPets] = useState(1)

  const [fPeople, setFPeople] = useState(4)
  const [fDays, setFDays] = useState(30)

  const [gWatts, setGWatts] = useState(1800)
  const [gHours, setGHours] = useState(8)
  const [gDays, setGDays] = useState(7)

  const [hTemp, setHTemp] = useState(-10)
  const [hDays, setHDays] = useState(14)

  const waterL = (wPeople * 4 + wPets * 1) * wDays
  const kcal = fPeople * 2100 * fDays
  const genL = Math.round(gWatts * 0.0008 * gHours * gDays * 10) / 10
  const cordsPerDay = Math.max(0.01, (18 - hTemp) * 0.0025)
  const cords = Math.round(cordsPerDay * hDays * 100) / 100

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Calc title="Water storage" icon={<Droplets className="size-4" />} description="4 L/person/day drinking + hygiene; 1 L/pet">
        <div className="flex flex-col gap-4">
          <Field id="w-p" label="People" value={wPeople} unit="" min={1} max={10} onChange={setWPeople} />
          <Field id="w-pets" label="Pets" value={wPets} unit="" min={0} max={5} onChange={setWPets} />
          <Field id="w-d" label="Duration" value={wDays} unit="days" min={3} max={90} onChange={setWDays} />
        </div>
        <Result items={[{ label: 'Water required', value: `${waterL} L`, strong: true }, { label: '4 L jugs', value: `${Math.ceil(waterL / 4)}` }]} />
      </Calc>
      <Calc title="Food reserve" icon={<Utensils className="size-4" />} description="2,100 kcal/person/day average">
        <div className="flex flex-col gap-4">
          <Field id="f-p" label="People" value={fPeople} unit="" min={1} max={10} onChange={setFPeople} />
          <Field id="f-d" label="Duration" value={fDays} unit="days" min={3} max={365} onChange={setFDays} />
        </div>
        <Result
          items={[
            { label: 'Calories', value: `${(kcal / 1000).toLocaleString()}k kcal`, strong: true },
            { label: 'Rice equiv.', value: `${Math.round(kcal / 3600)} kg` },
          ]}
        />
      </Calc>
      <Calc title="Generator fuel" icon={<Zap className="size-4" />} description="Approx. 0.8 L/kWh for a portable gasoline unit">
        <div className="flex flex-col gap-4">
          <Field id="g-w" label="Average load" value={gWatts} unit="W" min={200} max={5000} step={100} onChange={setGWatts} />
          <Field id="g-h" label="Runtime per day" value={gHours} unit="h" min={1} max={24} onChange={setGHours} />
          <Field id="g-d" label="Duration" value={gDays} unit="days" min={1} max={30} onChange={setGDays} />
        </div>
        <Result items={[{ label: 'Gasoline required', value: `${genL} L`, strong: true }, { label: '20 L jerry cans', value: `${Math.ceil(genL / 20)}` }]} />
      </Calc>
      <Calc title="Wood heating" icon={<Flame className="size-4" />} description="Detached home, efficient stove, 18 °C indoor target">
        <div className="flex flex-col gap-4">
          <Field id="h-t" label="Average outdoor temp" value={hTemp} unit="°C" min={-30} max={15} onChange={setHTemp} />
          <Field id="h-d" label="Duration" value={hDays} unit="days" min={1} max={120} onChange={setHDays} />
        </div>
        <Result items={[{ label: 'Firewood required', value: `${cords} cords`, strong: true }, { label: 'Per day', value: `${cordsPerDay.toFixed(3)} cords` }]} />
      </Calc>
    </div>
  )
}
