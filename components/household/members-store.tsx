'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { SEED_MEMBERS, type Member } from '@/lib/members'

type MembersContextValue = {
  members: Member[]
  saveMember: (member: Member) => void
  removeMember: (id: string) => void
}

const MembersContext = createContext<MembersContextValue | null>(null)

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Member[]>(SEED_MEMBERS)

  const saveMember = useCallback((member: Member) => {
    setMembers((prev) =>
      prev.some((m) => m.id === member.id) ? prev.map((m) => (m.id === member.id ? member : m)) : [...prev, member],
    )
  }, [])

  const removeMember = useCallback((id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const value = useMemo(() => ({ members, saveMember, removeMember }), [members, saveMember, removeMember])
  return <MembersContext.Provider value={value}>{children}</MembersContext.Provider>
}

export function useMembers() {
  const ctx = useContext(MembersContext)
  if (!ctx) throw new Error('useMembers must be used within MembersProvider')
  return ctx
}
