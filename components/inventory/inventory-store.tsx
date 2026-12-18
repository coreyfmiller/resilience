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
import {
  createStore,
  requestPersistentStorage,
  STORES,
  storageStatus,
} from '@/lib/store/local-store'
import type { InventoryRecord } from '@/lib/inventory/item'

const store = createStore<InventoryRecord>(STORES.inventory)

type InventoryContextValue = {
  records: InventoryRecord[]
  /** True until the first load from disk finishes. Distinguishes "empty" from
   *  "not loaded yet", which otherwise flashes an empty state on every visit. */
  loading: boolean
  /** Set when persistence failed, so the UI can warn instead of losing data silently. */
  error: string | null
  /** Whether the browser has promised not to evict this data. */
  persistent: boolean
  save: (record: InventoryRecord) => Promise<void>
  saveMany: (records: InventoryRecord[]) => Promise<void>
  remove: (id: string) => Promise<void>
  clearAll: () => Promise<void>
  /** Replace the whole inventory. Used when restoring a backup. */
  replaceAll: (records: InventoryRecord[]) => Promise<void>
}

const InventoryContext = createContext<InventoryContextValue | null>(null)

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<InventoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [persistent, setPersistent] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        // Ask for durable storage before writing anything. On Safari this is
        // the difference between keeping an inventory and losing it after a
        // week of not opening the app.
        const granted = await requestPersistentStorage()
        const status = await storageStatus()
        const loaded = await store.getAll()
        if (cancelled) return
        setPersistent(granted || status.persistent)
        setRecords(loaded.sort(byName))
        setError(null)
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Could not read saved inventory')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const save = useCallback(async (record: InventoryRecord) => {
    // Optimistic: update immediately, roll back only if the write fails.
    const previous = await snapshot(setRecords, (prev) =>
      [...prev.filter((r) => r.id !== record.id), record].sort(byName),
    )
    try {
      await store.put(record)
      setError(null)
    } catch (e) {
      setRecords(previous)
      setError(e instanceof Error ? e.message : 'Could not save item')
      throw e
    }
  }, [])

  const saveMany = useCallback(async (incoming: InventoryRecord[]) => {
    if (incoming.length === 0) return
    const ids = new Set(incoming.map((r) => r.id))
    const previous = await snapshot(setRecords, (prev) =>
      [...prev.filter((r) => !ids.has(r.id)), ...incoming].sort(byName),
    )
    try {
      await store.putMany(incoming)
      setError(null)
    } catch (e) {
      setRecords(previous)
      setError(e instanceof Error ? e.message : 'Could not save items')
      throw e
    }
  }, [])

  const remove = useCallback(async (id: string) => {
    const previous = await snapshot(setRecords, (prev) => prev.filter((r) => r.id !== id))
    try {
      await store.remove(id)
      setError(null)
    } catch (e) {
      setRecords(previous)
      setError(e instanceof Error ? e.message : 'Could not remove item')
      throw e
    }
  }, [])

  const clearAll = useCallback(async () => {
    const previous = await snapshot(setRecords, () => [])
    try {
      await store.clear()
      setError(null)
    } catch (e) {
      setRecords(previous)
      setError(e instanceof Error ? e.message : 'Could not clear inventory')
      throw e
    }
  }, [])

  const replaceAll = useCallback(async (incoming: InventoryRecord[]) => {
    const previous = await snapshot(setRecords, () => [...incoming].sort(byName))
    try {
      await store.replaceAll(incoming)
      setError(null)
    } catch (e) {
      setRecords(previous)
      setError(e instanceof Error ? e.message : 'Could not restore inventory')
      throw e
    }
  }, [])

  const value = useMemo(
    () => ({ records, loading, error, persistent, save, saveMany, remove, clearAll, replaceAll }),
    [records, loading, error, persistent, save, saveMany, remove, clearAll, replaceAll],
  )

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>
}

export function useInventory() {
  const ctx = useContext(InventoryContext)
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider')
  return ctx
}

/* ---------- helpers ---------- */

function byName(a: InventoryRecord, b: InventoryRecord) {
  return a.name.localeCompare(b.name)
}

/**
 * Apply an update and return the pre-update state, so a failed write can be
 * rolled back. Uses the functional setter to avoid reading stale state.
 */
function snapshot(
  setter: React.Dispatch<React.SetStateAction<InventoryRecord[]>>,
  update: (prev: InventoryRecord[]) => InventoryRecord[],
): Promise<InventoryRecord[]> {
  return new Promise((resolve) => {
    setter((prev) => {
      resolve(prev)
      return update(prev)
    })
  })
}
