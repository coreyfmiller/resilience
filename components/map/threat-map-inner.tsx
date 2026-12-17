'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useState } from 'react'
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { useTheme } from 'next-themes'
import { CloudSnow, Crosshair, Layers, Minus, Plus, Zap, Building2 } from 'lucide-react'
import { MAP_ZONES, type MapZone } from '@/lib/data'
import { SEVERITY_HEX, SEVERITY_LABEL, type Severity } from '@/lib/severity'
import { cn } from '@/lib/utils'

const CENTER: [number, number] = [45.6, -62.4]
const ZOOM = 6

type LayerKey = MapZone['type']

const LAYERS: { key: LayerKey; label: string; icon: typeof Zap }[] = [
  { key: 'weather', label: 'Weather warnings', icon: CloudSnow },
  { key: 'outage', label: 'Electrical outages', icon: Zap },
  { key: 'infrastructure', label: 'Infrastructure alerts', icon: Building2 },
]

function MapControls() {
  const map = useMap()
  const btn =
    'flex size-7 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
  return (
    <div className="absolute top-3 right-3 z-[1000] flex flex-col overflow-hidden rounded-md border bg-card/95 backdrop-blur">
      <button type="button" className={btn} aria-label="Zoom in" onClick={() => map.zoomIn()}>
        <Plus className="size-3.5" />
      </button>
      <span className="h-px bg-border" aria-hidden="true" />
      <button type="button" className={btn} aria-label="Zoom out" onClick={() => map.zoomOut()}>
        <Minus className="size-3.5" />
      </button>
      <span className="h-px bg-border" aria-hidden="true" />
      <button type="button" className={btn} aria-label="Reset view" onClick={() => map.flyTo(CENTER, ZOOM, { duration: 0.6 })}>
        <Crosshair className="size-3.5" />
      </button>
    </div>
  )
}

function InvalidateOnResize() {
  const map = useMap()
  useEffect(() => {
    const el = map.getContainer()
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(el)
    return () => ro.disconnect()
  }, [map])
  return null
}

export default function ThreatMapInner({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { resolvedTheme } = useTheme()
  const [active, setActive] = useState<Record<LayerKey, boolean>>({ weather: true, outage: true, infrastructure: true })
  const dark = resolvedTheme !== 'light'
  const tiles = dark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

  const zones = MAP_ZONES.filter((z) => active[z.type])

  return (
    <div className={cn('relative isolate overflow-hidden', className)}>
      <MapContainer
        center={CENTER}
        zoom={ZOOM}
        minZoom={5}
        maxZoom={11}
        zoomControl={false}
        scrollWheelZoom={false}
        attributionControl
        className="size-full"
      >
        <TileLayer key={tiles} url={tiles} attribution='&copy; OpenStreetMap &copy; CARTO' />
        {zones.map((z) => {
          const color = SEVERITY_HEX[z.severity]
          if (z.type === 'weather') {
            return (
              <Circle
                key={z.id}
                center={[z.lat, z.lng]}
                radius={z.radiusKm * 1000}
                pathOptions={{ color, weight: 1, opacity: 0.7, fillColor: color, fillOpacity: 0.12, dashArray: '4 4' }}
              >
                <Tooltip className="riq-tooltip" sticky>
                  <strong>{z.label}</strong> · {z.detail}
                </Tooltip>
              </Circle>
            )
          }
          return (
            <CircleMarker
              key={z.id}
              center={[z.lat, z.lng]}
              radius={z.type === 'outage' ? Math.max(5, z.radiusKm / 1.4) : 6}
              pathOptions={{
                color,
                weight: z.type === 'infrastructure' ? 2 : 1,
                fillColor: z.type === 'infrastructure' ? '#0B1120' : color,
                fillOpacity: z.type === 'infrastructure' ? 0.9 : 0.45,
              }}
            >
              <Tooltip className="riq-tooltip" direction="top" offset={[0, -6]}>
                <strong>{z.label}</strong> · {z.detail}
              </Tooltip>
            </CircleMarker>
          )
        })}
        <MapControls />
        <InvalidateOnResize />
      </MapContainer>

      {/* Layer toggles */}
      <div className="absolute top-3 left-3 z-[1000] flex flex-col gap-1 rounded-md border bg-card/95 p-1.5 backdrop-blur">
        <p className="flex items-center gap-1.5 px-1.5 pt-0.5 pb-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
          <Layers className="size-3" aria-hidden="true" /> Layers
        </p>
        {LAYERS.map((l) => {
          const Icon = l.icon
          const on = active[l.key]
          const count = MAP_ZONES.filter((z) => z.type === l.key).length
          return (
            <button
              key={l.key}
              type="button"
              aria-pressed={on}
              onClick={() => setActive((s) => ({ ...s, [l.key]: !s[l.key] }))}
              className={cn(
                'flex h-7 items-center gap-2 rounded-sm px-1.5 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                on ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                className={cn('flex size-3.5 items-center justify-center rounded-[3px] border', on ? 'border-primary bg-primary' : 'border-border')}
                aria-hidden="true"
              >
                {on && <span className="size-1.5 rounded-[1px] bg-primary-foreground" />}
              </span>
              <Icon className="size-3.5" aria-hidden="true" />
              {!compact && <span>{l.label}</span>}
              <span className="ml-auto pl-2 font-mono text-[10px] text-muted-foreground tabular">{count}</span>
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border bg-card/95 px-2.5 py-1.5 backdrop-blur">
        <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">Risk</span>
        {(['normal', 'elevated', 'high', 'critical'] as Severity[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5 text-[11px]">
            <span className="size-2 rounded-full" style={{ backgroundColor: SEVERITY_HEX[s] }} aria-hidden="true" />
            {SEVERITY_LABEL[s]}
          </span>
        ))}
        {!compact && (
          <>
            <span className="h-3 w-px bg-border" aria-hidden="true" />
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="size-2.5 rounded-full border border-dashed border-muted-foreground" aria-hidden="true" /> Warning area
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="size-2.5 rounded-full border-2 border-muted-foreground" aria-hidden="true" /> Asset alert
            </span>
          </>
        )}
      </div>
    </div>
  )
}
