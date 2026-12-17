import type { Metadata } from 'next'
import { PageHeader, Panel } from '@/components/riq/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { HOUSEHOLD } from '@/lib/data'

export const metadata: Metadata = { title: 'Settings' }

const NOTIFS = [
  { id: 'n1', label: 'Critical regional alerts', desc: 'Push + SMS for critical warnings in saved regions', on: true },
  { id: 'n2', label: 'Inventory expiry reminders', desc: 'Weekly digest of items expiring within 30 days', on: true },
  { id: 'n3', label: 'AI-enabled threat bulletins', desc: 'Deepfake and synthetic-media advisories', on: true },
  { id: 'n4', label: 'Preparedness score changes', desc: 'Notify when score moves by more than 5 points', on: false },
]

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-4">
      <PageHeader eyebrow="Resources" title="Settings" description="Household profile, monitored regions and notification preferences." />
      <Panel title="Household profile">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            ['hh-name', 'Household name', HOUSEHOLD.name],
            ['hh-loc', 'Primary location', HOUSEHOLD.location],
            ['hh-members', 'Members', HOUSEHOLD.composition],
            ['hh-dwelling', 'Dwelling & heating', HOUSEHOLD.dwelling],
          ].map(([id, label, value]) => (
            <div key={id} className="flex flex-col gap-1.5">
              <Label htmlFor={id} className="text-xs">
                {label}
              </Label>
              <Input id={id} defaultValue={value} className="h-8 text-xs" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Notifications" bodyClassName="p-0">
        <ul className="divide-y divide-border/60">
          {NOTIFS.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <Label htmlFor={n.id} className="text-xs font-semibold">
                  {n.label}
                </Label>
                <p className="text-[11px] text-muted-foreground">{n.desc}</p>
              </div>
              <Switch id={n.id} defaultChecked={n.on} />
            </li>
          ))}
        </ul>
      </Panel>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline">Cancel</Button>
        <Button size="sm">Save changes</Button>
      </div>
    </div>
  )
}
