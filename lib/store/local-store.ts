/**
 * Local-first storage.
 *
 * Household data — members, inventory, plans — never leaves the device. This is
 * the storage layer that makes that true, and it is deliberately dependency-free:
 * a thin typed wrapper over IndexedDB with a localStorage fallback.
 *
 * Why IndexedDB rather than localStorage as the primary: localStorage is
 * synchronous (it blocks the main thread), capped near 5 MB, and string-only.
 * Inventory with photos or a long history outgrows it.
 *
 * THE iOS PROBLEM
 * Safari evicts IndexedDB after roughly seven days without a visit, unless the
 * site is installed to the home screen or granted persistent storage. A
 * preparedness app is opened rarely by nature — a family could lose their entire
 * inventory precisely *because* nothing went wrong for a month. That is the
 * worst failure this product could have, so requestPersistentStorage() exists
 * and should be called early, and export-to-file must stay prominent rather
 * than being buried in a settings menu.
 */

const DB_NAME = 'resilience'
const DB_VERSION = 1

/** Object stores. Add here and bump DB_VERSION to migrate. */
export const STORES = {
  inventory: 'inventory',
  members: 'members',
  settings: 'settings',
} as const

export type StoreName = (typeof STORES)[keyof typeof STORES]

const ALL_STORES: StoreName[] = [STORES.inventory, STORES.members, STORES.settings]

/** Anything persisted must be identifiable. */
export type Identified = { id: string }

/* ---------- Capability detection ---------- */

function hasIndexedDB(): boolean {
  try {
    return typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && globalThis.indexedDB !== null
  } catch {
    return false
  }
}

/**
 * Current schema version of persisted records.
 *
 * Bump when a stored shape changes, and add a migration in the relevant
 * `withDefaults`. Data loss in this app is uniquely bad: a household may only
 * open it twice a year, and losing their inventory is worse than never having
 * recorded it, because they believe they are prepared.
 */
export const SCHEMA_VERSION = 1

/* ---------- IndexedDB ---------- */

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      for (const name of ALL_STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' })
        }
      }
    }

    request.onsuccess = () => {
      const db = request.result
      // A version change elsewhere (another tab) invalidates this handle.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }

    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'))
    request.onblocked = () => reject(new Error('IndexedDB blocked by another tab'))
  })

  // Do not cache a rejected promise — a later attempt may succeed.
  dbPromise.catch(() => {
    dbPromise = null
  })

  return dbPromise
}

function tx<T>(
  storeName: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(storeName, mode)
        const request = run(transaction.objectStore(storeName))
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
        transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'))
      }),
  )
}

/* ---------- localStorage fallback ---------- */

const fallbackKey = (storeName: StoreName) => `${DB_NAME}:${storeName}`

function fallbackRead<T>(storeName: StoreName): T[] {
  try {
    const raw = globalThis.localStorage?.getItem(fallbackKey(storeName))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function fallbackWrite<T>(storeName: StoreName, items: T[]): void {
  try {
    globalThis.localStorage?.setItem(fallbackKey(storeName), JSON.stringify(items))
  } catch {
    // Quota exceeded or storage disabled. Swallowing is wrong, but throwing
    // here would break the UI; callers surface persistence failures via
    // isPersistenceAvailable().
  }
}

/* ---------- Public API ---------- */

export type LocalStore<T extends Identified> = {
  getAll(): Promise<T[]>
  get(id: string): Promise<T | undefined>
  put(item: T): Promise<void>
  putMany(items: T[]): Promise<void>
  remove(id: string): Promise<void>
  clear(): Promise<void>
  replaceAll(items: T[]): Promise<void>
}

/**
 * Create a store for one collection.
 *
 * The backend is chosen per call rather than once at module load. These modules
 * are evaluated during server rendering as well as in the browser, and binding
 * the backend at import time meant a store constructed on the server kept the
 * no-op fallback forever. Deciding per operation removes that whole class of
 * bug, and also lets writes fall back to localStorage if IndexedDB fails at
 * runtime — private browsing modes reject it outright.
 */
export function createStore<T extends Identified>(storeName: StoreName): LocalStore<T> {
  function fallback(): LocalStore<T> {
    return {
      async getAll() {
        return fallbackRead<T>(storeName)
      },
      async get(id) {
        return fallbackRead<T>(storeName).find((i) => i.id === id)
      },
      async put(item) {
        const items = fallbackRead<T>(storeName)
        const index = items.findIndex((i) => i.id === item.id)
        if (index >= 0) items[index] = item
        else items.push(item)
        fallbackWrite(storeName, items)
      },
      async putMany(incoming) {
        const items = fallbackRead<T>(storeName)
        for (const item of incoming) {
          const index = items.findIndex((i) => i.id === item.id)
          if (index >= 0) items[index] = item
          else items.push(item)
        }
        fallbackWrite(storeName, items)
      },
      async remove(id) {
        fallbackWrite(
          storeName,
          fallbackRead<T>(storeName).filter((i) => i.id !== id),
        )
      },
      async clear() {
        fallbackWrite(storeName, [])
      },
      async replaceAll(items) {
        fallbackWrite(storeName, items)
      },
    }
  }

  /** Run against IndexedDB, falling back to localStorage on any failure. */
  async function withIdb<R>(run: () => Promise<R>, recover: () => Promise<R>): Promise<R> {
    if (!hasIndexedDB()) return recover()
    try {
      return await run()
    } catch {
      return recover()
    }
  }

  function writeAll(items: T[], clearFirst: boolean): Promise<void> {
    return openDb().then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const transaction = db.transaction(storeName, 'readwrite')
          const objectStore = transaction.objectStore(storeName)
          if (clearFirst) objectStore.clear()
          for (const item of items) objectStore.put(item)
          transaction.oncomplete = () => resolve()
          transaction.onerror = () => reject(transaction.error)
          transaction.onabort = () => reject(transaction.error)
        }),
    )
  }

  return {
    getAll: () =>
      withIdb(
        () => tx<T[]>(storeName, 'readonly', (s) => s.getAll() as IDBRequest<T[]>),
        () => fallback().getAll(),
      ),
    get: (id) =>
      withIdb(
        () => tx<T | undefined>(storeName, 'readonly', (s) => s.get(id) as IDBRequest<T | undefined>),
        () => fallback().get(id),
      ),
    put: (item) =>
      withIdb(
        () => tx(storeName, 'readwrite', (s) => s.put(item)).then(() => undefined),
        () => fallback().put(item),
      ),
    putMany: (items) =>
      withIdb(
        () => writeAll(items, false),
        () => fallback().putMany(items),
      ),
    remove: (id) =>
      withIdb(
        () => tx(storeName, 'readwrite', (s) => s.delete(id)).then(() => undefined),
        () => fallback().remove(id),
      ),
    clear: () =>
      withIdb(
        () => tx(storeName, 'readwrite', (s) => s.clear()).then(() => undefined),
        () => fallback().clear(),
      ),
    replaceAll: (items) =>
      withIdb(
        () => writeAll(items, true),
        () => fallback().replaceAll(items),
      ),
  }
}

/* ---------- Durability ---------- */

/**
 * Ask the browser not to evict this data.
 *
 * Chrome usually grants silently once the site shows engagement. Safari is the
 * reason this matters: without it, inventory can vanish after a week of not
 * opening the app. Returns whether storage is now persistent.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted?.()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

/** Current storage status, for showing the user an honest warning. */
export async function storageStatus(): Promise<{
  persistent: boolean
  usageBytes?: number
  quotaBytes?: number
  backend: 'indexeddb' | 'localstorage' | 'none'
}> {
  const backend: 'indexeddb' | 'localstorage' | 'none' = hasIndexedDB()
    ? 'indexeddb'
    : typeof globalThis.localStorage !== 'undefined'
      ? 'localstorage'
      : 'none'

  try {
    const persistent = (await navigator.storage?.persisted?.()) ?? false
    const estimate = await navigator.storage?.estimate?.()
    return { persistent, usageBytes: estimate?.usage, quotaBytes: estimate?.quota, backend }
  } catch {
    return { persistent: false, backend }
  }
}
