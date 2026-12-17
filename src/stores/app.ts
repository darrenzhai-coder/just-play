import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { getFeature } from '../features/registry'
import { clearStorage, readStorage } from '../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../services/storageFeedback'

export type Theme = 'light' | 'dark'
export interface RecentItem { id: string; visitedAt: number }
export interface FeatureSettings {
  muyuSound: boolean
  muyuInterval: number
  pomodoroWorkMinutes: number
  pomodoroBreakMinutes: number
  haptics: boolean
  displayFont: boolean
}
interface AppData {
  theme: Theme
  muted: boolean
  favorites: string[]
  recent: RecentItem[]
  featureSettings: FeatureSettings
}

const defaults: AppData = {
  theme: 'light', muted: false, favorites: [], recent: [],
  featureSettings: {
    muyuSound: true, muyuInterval: 800, pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5, haptics: true, displayFont: true,
  },
}
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

function isAppData(value: unknown): value is AppData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<AppData>
  const settings = data.featureSettings as Partial<FeatureSettings> | undefined
  return (data.theme === 'light' || data.theme === 'dark')
    && typeof data.muted === 'boolean'
    && isStringArray(data.favorites) && data.favorites.every((id) => getFeature(id) !== undefined)
    && Array.isArray(data.recent) && data.recent.every((item: unknown) => {
      if (typeof item !== 'object' || item === null) return false
      const entry = item as Partial<RecentItem>
      return typeof entry.id === 'string' && getFeature(entry.id) !== undefined
        && typeof entry.visitedAt === 'number' && Number.isFinite(entry.visitedAt)
    })
    && settings !== undefined && typeof settings.muyuSound === 'boolean'
    && typeof settings.muyuInterval === 'number'
    && settings.muyuInterval >= 300 && settings.muyuInterval <= 3000
    && typeof settings.pomodoroWorkMinutes === 'number'
    && settings.pomodoroWorkMinutes >= 1 && settings.pomodoroWorkMinutes <= 120
    && typeof settings.pomodoroBreakMinutes === 'number'
    && settings.pomodoroBreakMinutes >= 1 && settings.pomodoroBreakMinutes <= 120
    && (settings.haptics === undefined || typeof settings.haptics === 'boolean')
    && (settings.displayFont === undefined || typeof settings.displayFont === 'boolean')
}

function freshDefaults(): AppData {
  return {
    ...defaults, favorites: [], recent: [],
    featureSettings: { ...defaults.featureSettings },
  }
}

export const useAppStore = defineStore('app', () => {
  const saved = readStorage<AppData>('app', freshDefaults(), isAppData)
  const theme = ref(saved.theme)
  const muted = ref(saved.muted)
  const favorites = ref([...saved.favorites])
  const recent = ref(
    saved.recent.map((item) => ({ ...item }))
      .sort((a, b) => b.visitedAt - a.visitedAt).slice(0, 6),
  )
  const featureSettings = ref({ ...defaults.featureSettings, ...saved.featureSettings })
  const isFavorite = computed(() => (id: string) => favorites.value.includes(id))
  let isClearing = false

  function applyTheme(): void {
    document.documentElement.dataset.theme = theme.value
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', theme.value === 'dark' ? '#17151f' : '#f7f4ed',
    )
  }
  function persist(): void {
    if (isClearing) return
    const data: AppData = {
      theme: theme.value, muted: muted.value, favorites: favorites.value,
      recent: recent.value, featureSettings: featureSettings.value,
    }
    writeStorage('app', data)
  }
  watch([theme, muted, favorites, recent, featureSettings], persist, { deep: true })
  watch(theme, applyTheme, { immediate: true })
  watch(() => featureSettings.value.displayFont, (enabled) => {
    document.documentElement.dataset.displayFont = String(enabled)
  }, { immediate: true })

  function toggleTheme(): void { theme.value = theme.value === 'light' ? 'dark' : 'light' }
  function toggleMuted(): void { muted.value = !muted.value }
  function toggleFavorite(id: string): void {
    if (getFeature(id) === undefined) return
    favorites.value = isFavorite.value(id)
      ? favorites.value.filter((item) => item !== id)
      : [...favorites.value, id]
  }
  function markVisited(id: string): void {
    if (getFeature(id) === undefined) return
    recent.value = [
      { id, visitedAt: Date.now() },
      ...recent.value.filter((item) => item.id !== id),
    ].slice(0, 6)
  }
  function updateFeatureSettings(patch: Partial<FeatureSettings>): void {
    featureSettings.value = { ...featureSettings.value, ...patch }
  }
  function clearAllData(): void {
    isClearing = true
    const initial = freshDefaults()
    theme.value = initial.theme
    muted.value = initial.muted
    favorites.value = []
    recent.value = []
    featureSettings.value = { ...initial.featureSettings }
    clearStorage()
    window.setTimeout(() => { isClearing = false }, 0)
  }
  return {
    theme, muted, favorites, recent, featureSettings, isFavorite,
    toggleTheme, toggleMuted, toggleFavorite, markVisited,
    updateFeatureSettings, clearAllData,
  }
})