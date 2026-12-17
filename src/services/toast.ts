import { ref } from 'vue'

export const toastMessage = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

export function showToast(message: string): void {
  if (toastTimer !== undefined) clearTimeout(toastTimer)
  toastMessage.value = message
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
    toastTimer = undefined
  }, 2200)
}