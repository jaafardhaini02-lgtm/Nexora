export function isPersistentAuthStorageAvailable(storage) {
  try {
    const target = storage ?? globalThis.localStorage
    if (!target || typeof target.setItem !== 'function' || typeof target.removeItem !== 'function') return false
    const key = `nexora-auth-storage-check-${Math.random().toString(36).slice(2)}`
    target.setItem(key, '1')
    target.removeItem(key)
    return true
  } catch {
    return false
  }
}
