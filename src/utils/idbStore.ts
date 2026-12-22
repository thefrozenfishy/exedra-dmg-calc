// A small key-value store in IndexedDB, for app data too big for localStorage (~5 MB per site), e.g. the PvE Simulator's
// "Find ideal config" results. Values are stored with the structured clone (plain data; no Vue proxies). Failures
// (private mode, quota) resolve to undefined / false: callers treat the store as best effort.
const DB = 'exedra-dmg-calc'
const STORE = 'kv'
let dbp: Promise<IDBDatabase> | undefined

function db(): Promise<IDBDatabase> {
    return dbp ??= new Promise((resolve, reject) => {
        const r = indexedDB.open(DB, 1)
        r.onupgradeneeded = () => r.result.createObjectStore(STORE)
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => { dbp = undefined; reject(r.error) }
    })
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
    try {
        const d = await db()
        return await new Promise<T | undefined>((resolve, reject) => {
            const r = d.transaction(STORE, 'readonly').objectStore(STORE).get(key)
            r.onsuccess = () => resolve(r.result as T | undefined)
            r.onerror = () => reject(r.error)
        })
    } catch { return undefined }
}

export async function idbSet(key: string, value: unknown): Promise<boolean> {
    try {
        const d = await db()
        return await new Promise<boolean>((resolve, reject) => {
            const tx = d.transaction(STORE, 'readwrite')
            tx.objectStore(STORE).put(value, key)
            tx.oncomplete = () => resolve(true)
            tx.onerror = () => reject(tx.error)
        })
    } catch { return false }
}
