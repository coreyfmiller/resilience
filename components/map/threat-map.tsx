'use client'

import dynamic from 'next/dynamic'

export const ThreatMap = dynamic(() => import('./threat-map-inner'), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-surface">
      <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Loading geospatial layers…</p>
    </div>
  ),
})
