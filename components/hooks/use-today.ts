'use client'

import { useEffect, useState } from 'react'
import { startOfDay } from '@/lib/time'

/**
 * Today's date, resolved on the client after mount.
 *
 * Returns null during server render and the first client render. Every page in
 * this app is statically prerendered, so reading the clock during render would
 * bake the build date into the HTML — which is the bug this replaces. Callers
 * should treat null as "relative dates not known yet" and show absolute dates
 * until it resolves.
 *
 * Also re-resolves when the tab regains focus, so a session left open overnight
 * does not keep reporting yesterday.
 */
export function useToday(): Date | null {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => {
    const sync = () => {
      setToday((previous) => {
        const next = startOfDay(new Date())
        // Preserve referential stability so dependent memos do not rerun hourly.
        return previous && previous.getTime() === next.getTime() ? previous : next
      })
    }

    sync()

    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync()
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', sync)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', sync)
    }
  }, [])

  return today
}
