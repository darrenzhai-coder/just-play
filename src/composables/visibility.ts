import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useDocumentVisibility() {
  const isVisible = ref(!document.hidden)
  const update = () => { isVisible.value = !document.hidden }
  onMounted(() => document.addEventListener('visibilitychange', update))
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', update))
  return { isVisible }
}