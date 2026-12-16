import { storagePrefix, storageSchemaVersion } from '../config/app'

interface StorageEnvelope<T> {
  version: number
  data: T
}

export function storageKey(name: string): string {
  return `${storagePrefix}:${name}`
}

export function readStorage<T>(
  name: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): T {
  try {
    const raw = window.localStorage.getItem(storageKey(name))
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || !('version' in parsed) || !('data' in parsed)) {
      return fallback
    }
    const envelope = parsed as StorageEnvelope<unknown>
    if (envelope.version !== storageSchemaVersion || !isValid(envelope.data)) return fallback
    return envelope.data
  } catch {
    return fallback
  }
}

export function writeStorage<T>(name: string, data: T): boolean {
  try {
    const envelope: StorageEnvelope<T> = { version: storageSchemaVersion, data }
    window.localStorage.setItem(storageKey(name), JSON.stringify(envelope))
    return true
  } catch {
    return false
  }
}

export function clearStorage(): void {
  try {
    const keys: string[] = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key?.startsWith(`${storagePrefix}:`)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // Storage may be disabled; the in-memory reset still works.
  }
}