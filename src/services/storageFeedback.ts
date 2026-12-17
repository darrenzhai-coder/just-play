import { computed, ref } from 'vue'
import { writeStorage } from './storage'

const failedKeys = ref(new Set<string>())
export const hasStorageError = computed(() => failedKeys.value.size > 0)

export function writeStorageWithFeedback<T>(name: string, data: T): boolean {
  const succeeded = writeStorage(name, data)
  const nextFailures = new Set(failedKeys.value)
  if (succeeded) nextFailures.delete(name)
  else nextFailures.add(name)
  failedKeys.value = nextFailures
  return succeeded
}

export function dismissStorageErrors(): void {
  failedKeys.value = new Set()
}