'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { THREAT_TIMELINE } from '@/lib/data'
import { axisTick, tooltipStyle } from '@/components/charts/preparedness-charts'

const SERIES = [
  { key: 'cyber', label: 'Cyber', color: 'var(--status-critical)' },
  { key: 'weather', label: 'Weather', color: 'var(--status-info)' },
  { key: 'electrical', label: 'Electrical', color: 'var(--status-elevated)' },
  { key: 'supply', label: 'Supply chain', color: 'var(--primary)' },
] as const

export function IncidentTimeline({ height = 240 }: { height?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px]" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </span>
        ))}
      </div>
      <div style={{ height }} role="img" aria-label="Stacked area chart of daily incident counts by category over the last 14 days">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={THREAT_TIMELINE} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="day" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--border)' }} />
            {SERIES.map((s) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stackId="1"
                stroke={s.color}
                fill={s.color}
                fillOpacity={0.18}
                strokeWidth={1.25}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
