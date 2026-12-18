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
import type { Member } from '@/lib/members'

const store = createStore<Member>(STORES.members)

type MembersContextValue = {
  members: Member[]
  /** True until the first read from disk completes. Distinguishes "no members
   *  yet" from "not loaded", which otherwise flashes onboarding on every visit. */
  loading: boolean
  error: string | null
  saveMember: (member: Member) => Promise<void>
  removeMember: (id: string) => Promise<void>
  /** Replace the whole list. Used when restoring a backup. */
  replaceAll: (members: Member[]) => Promise<void>
}

const MembersContext = createContext<MembersContextValue | null>(null)

export function MembersProvider({ children }: { children: ReactNode }) {
  // Starts empty. There is no seed data: a preparedness figure computed from
  // someone else's family is worse than no figure at all.
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const stored = await store.getAll()
        if (!cancelled) setMembers(stored)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not read saved members')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const saveMember = useCallback(async (member: Member) => {
    let previous: Member[] = []
    setMembers((prev) => {
      previous = prev
      return prev.some((m) => m.id === member.id)
        ? prev.map((m) => (m.id === member.id ? member : m))
        : [...prev, member]
    })
    try {
      await store.put(member)
      setError(null)
    } catch (e) {
      setMembers(previous)
      setError(e instanceof Error ? e.message : 'Could not save member')
      throw e
    }
  }, [])

  const removeMember = useCallback(async (id: string) => {
    let previous: Member[] = []
    setMembers((prev) => {
      previous = prev
      return prev.filter((m) => m.id !== id)
    })
    try {
      await store.remove(id)
      setError(null)
    } catch (e) {
      setMembers(previous)
      setError(e instanceof Error ? e.message : 'Could not remove member')
      throw e
    }
  }, [])

  const replaceAll = useCallback(async (incoming: Member[]) => {
    let previous: Member[] = []
    setMembers((prev) => {
      previous = prev
      return incoming
    })
    try {
      await store.replaceAll(incoming)
      setError(null)
    } catch (e) {
      setMembers(previous)
      setError(e instanceof Error ? e.message : 'Could not restore members')
      throw e
    }
  }, [])

  const value = useMemo(
    () => ({ members, loading, error, saveMember, removeMember, replaceAll }),
    [members, loading, error, saveMember, removeMember, replaceAll],
  )
  return <MembersContext.Provider value={value}>{children}</MembersContext.Provider>
}

export function useMembers() {
  const ctx = useContext(MembersContext)
  if (!ctx) throw new Error('useMembers must be used within MembersProvider')
  return ctx
}
