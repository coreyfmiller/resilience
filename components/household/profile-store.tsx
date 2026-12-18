'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { createStore, STORES } from '@/lib/store/local-store'
import {
  DEFAULT_PROFILE,
  withDefaults,
  type HouseholdProfile,
} from '@/lib/household/profile'

const store = createStore<HouseholdProfile>(STORES.settings)

type ProfileContextValue = {
  profile: HouseholdProfile
  loading: boolean
  update: (patch: Partial<HouseholdProfile>) => Promise<void>
  /** Convenience for the target selector, which is used on several screens. */
  setTargetDays: (days: number) => Promise<void>
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const stored = await store.get('profile')
        if (!cancelled && stored) setProfile(withDefaults(stored))
      } catch {
        // Fall back to defaults; the profile is not worth blocking the app for.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const update = useCallback(async (patch: Partial<HouseholdProfile>) => {
    let next: HouseholdProfile = DEFAULT_PROFILE
    setProfile((prev) => {
      next = withDefaults({ ...prev, ...patch })
      return next
    })
    try {
      await store.put(next)
    } catch {
      // Keep the in-memory change; a failed write is surfaced by the inventory
      // store's error channel, which shares the same backend.
    }
  }, [])

  const setTargetDays = useCallback((days: number) => update({ targetDays: days }), [update])

  const value = useMemo(
    () => ({ profile, loading, update, setTargetDays }),
    [profile, loading, update, setTargetDays],
  )

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used within ProfileProvider')
  return ctx
}
