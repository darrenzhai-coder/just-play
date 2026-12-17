import { nextTick, onBeforeUnmount, ref } from 'vue'
import { hasStorageError } from '../services/storageFeedback'
import { showToast } from '../services/toast'
import { useAppStore } from '../stores/app'

export function useFavoriteFeedback() {
  const app = useAppStore()
  const burstingId = ref('')
  let burstTimer: ReturnType<typeof setTimeout> | undefined

  async function toggleFavorite(id: string, name: string): Promise<void> {
    const favorite = !app.isFavorite(id)
    app.toggleFavorite(id)
    burstingId.value = id
    if (burstTimer !== undefined) clearTimeout(burstTimer)
    burstTimer = setTimeout(() => { burstingId.value = '' }, 350)
    await nextTick()
    const action = favorite ? '已收藏' : '已取消收藏'
    showToast(hasStorageError.value ? `${action}${name}，但未能持久保存` : `${action}${name}`)
  }

  onBeforeUnmount(() => { if (burstTimer !== undefined) clearTimeout(burstTimer) })
  return { burstingId, toggleFavorite }
}