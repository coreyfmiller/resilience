'use client'

import {
  Bar,
  BarChart,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PREPAREDNESS_RADAR, RESOURCE_ENDURANCE } from '@/lib/data'
import { SEVERITY_HEX, severityForDays } from '@/lib/severity'

export const tooltipStyle = {
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 4,
    fontSize: 11,
    color: 'var(--popover-foreground)',
    padding: '6px 8px',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--popover-foreground)', padding: 0 },
  cursor: { fill: 'var(--accent)', opacity: 0.4 },
}

export const axisTick = { fill: 'var(--muted-foreground)', fontSize: 11 }

export function PreparednessRadar({ height = 260, data = PREPAREDNESS_RADAR }: { height?: number; data?: typeof PREPAREDNESS_RADAR }) {
  return (
    <div style={{ height }} role="img" aria-label="Radar chart of household preparedness scores by category against target">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="74%">
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis dataKey="area" tick={{ ...axisTick, fontSize: 10.5 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Target" dataKey="target" stroke="var(--status-info)" strokeDasharray="3 3" fill="transparent" strokeWidth={1} />
          <Radar name="Current" dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.22} strokeWidth={1.5} dot={{ r: 2, fill: 'var(--primary)' }} />
          <Tooltip {...tooltipStyle} cursor={false} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function EnduranceChart({
  height = 260,
  target = 7,
  data = RESOURCE_ENDURANCE,
}: {
  height?: number
  target?: number
  data?: { resource: string; days: number }[]
}) {
  const max = Math.max(target * 1.25, ...data.map((d) => d.days))
  return (
    <div style={{ height }} role="img" aria-label={`Horizontal bar chart of days each resource will last versus a ${target}-day target`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 0, left: 0 }} barCategoryGap={6}>
          <XAxis type="number" domain={[0, Math.ceil(max)]} tick={axisTick} axisLine={false} tickLine={false} unit="d" />
          <YAxis type="category" dataKey="resource" tick={axisTick} axisLine={false} tickLine={false} width={72} />
          <Tooltip {...tooltipStyle} formatter={(v) => [`${v} days`, 'Endurance']} />
          <ReferenceLine
            x={target}
            stroke="var(--status-info)"
            strokeDasharray="3 3"
            label={{ value: `Target ${target}d`, fill: 'var(--status-info)', fontSize: 10, position: 'top' }}
          />
          <Bar dataKey="days" radius={[0, 2, 2, 0]} label={{ position: 'right', fill: 'var(--muted-foreground)', fontSize: 10.5, formatter: (v: unknown) => `${v}d` }}>
            {data.map((d) => (
              <Cell key={d.resource} fill={SEVERITY_HEX[severityForDays(d.days, target)]} fillOpacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Sparkline({ data, color = 'var(--primary)', className }: { data: number[]; color?: string; className?: string }) {
  const w = 80
  const h = 24
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 2 - ((v - min) / range) * (h - 4)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
