import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useAppStore } from '../../src/stores/app'

describe('全局状态与持久化', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
  })

  it('收藏、最近使用与主题更新并写入本地', async () => {
    const store = useAppStore()
    vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2000)
    store.toggleFavorite('bubble')
    store.markVisited('bubble')
    store.markVisited('muyu')
    store.toggleTheme()
    await nextTick()
    expect(store.isFavorite('bubble')).toBe(true)
    expect(store.recent.map((item) => item.id)).toEqual(['muyu', 'bubble'])
    expect(document.documentElement.dataset.theme).toBe('dark')
    const raw = window.localStorage.getItem('just-play:app') ?? ''
    expect(JSON.parse(raw)).toMatchObject({ version: 1, data: { theme: 'dark', favorites: ['bubble'] } })
  })

  it('忽略未注册功能 ID', () => {
    const store = useAppStore()
    store.toggleFavorite('unknown')
    store.markVisited('unknown')
    expect(store.favorites).toEqual([])
    expect(store.recent).toEqual([])
  })

  it('清除全部数据后不会被待执行的 watcher 写回', async () => {
    const store = useAppStore()
    store.toggleFavorite('notes')
    store.updateFeatureSettings({ muyuInterval: 1000 })
    store.clearAllData()
    await nextTick()
    expect(store.favorites).toEqual([])
    expect(store.featureSettings.muyuInterval).toBe(800)
    expect(window.localStorage.getItem('just-play:app')).toBeNull()
  })

  it('旧版设置缺少震动字段时保留数据并回填默认值', () => {
    window.localStorage.setItem('just-play:app', JSON.stringify({
      version: 1,
      data: {
        theme: 'dark', muted: false, favorites: ['bubble'], recent: [],
        featureSettings: {
          muyuSound: true, muyuInterval: 800,
          pomodoroWorkMinutes: 25, pomodoroBreakMinutes: 5,
        },
      },
    }))
    setActivePinia(createPinia())
    const store = useAppStore()
    expect(store.featureSettings.haptics).toBe(true)
    expect(store.favorites).toEqual(['bubble'])
    expect(store.theme).toBe('dark')
  })
})