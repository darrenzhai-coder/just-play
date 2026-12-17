<script setup lang="ts">
import { reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { games, tools } from '../features/registry'
import { readStorage } from '../services/storage'
import { writeStorageWithFeedback } from '../services/storageFeedback'
import { useAppStore } from '../stores/app'
import AppIcon from './AppIcon.vue'

interface NavigationState { games: boolean; tools: boolean }
const emit = defineEmits<{ settings: [] }>()
const route = useRoute()
const app = useAppStore()
const isNavigationState = (value: unknown): value is NavigationState => {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<NavigationState>
  return typeof state.games === 'boolean' && typeof state.tools === 'boolean'
}
const expanded = reactive<NavigationState>(
  readStorage('navigation', { games: false, tools: false }, isNavigationState),
)
const groups = [
  { id: 'games' as const, name: '小游戏', features: games },
  { id: 'tools' as const, name: '小工具', features: tools },
]
watch(expanded, (value) => writeStorageWithFeedback('navigation', { ...value }))
const isSection = (section: 'games' | 'tools') =>
  route.path.startsWith(`/${section}`) || (route.path === '/' && route.query.section === section)
</script>

<template>
  <aside class="sidebar" aria-label="应用侧栏">
    <RouterLink class="brand" to="/" aria-label="就是玩首页">
      <span class="brand-mark"><AppIcon name="sparkles" :size="25" /></span>
      <span><strong>就是玩<span>！</span></strong><small>口袋游乐场</small></span>
    </RouterLink>

    <nav class="nav-links" aria-label="主导航">
      <RouterLink class="nav-link" :class="{ active: route.path === '/' && !route.query.section }" to="/">
        <AppIcon name="home" /><span>首页</span><i />
      </RouterLink>
      <RouterLink class="nav-link" :class="{ active: isSection('games') }" to="/?section=games">
        <AppIcon name="gamepad" /><span>解压小游戏</span><i />
      </RouterLink>
      <RouterLink class="nav-link" :class="{ active: isSection('tools') }" to="/?section=tools">
        <AppIcon name="tools" /><span>常用小工具</span><i />
      </RouterLink>
    </nav>

    <nav class="desktop-feature-nav" aria-label="功能直达">
      <div v-for="group in groups" :key="group.id" class="feature-nav-group">
        <button
          class="group-toggle" type="button" :aria-expanded="expanded[group.id]"
          :aria-controls="`nav-group-${group.id}`" :data-testid="`nav-group-${group.id}`"
          @click="expanded[group.id] = !expanded[group.id]"
        >
          <span>{{ group.name }}</span><small>{{ group.features.length }}</small>
          <AppIcon name="arrow" :size="14" :class="{ opened: expanded[group.id] }" />
        </button>
        <Transition name="nav-expand">
          <div v-if="expanded[group.id]" :id="`nav-group-${group.id}`" class="group-links">
            <RouterLink
              v-for="feature in group.features" :key="feature.id" :to="feature.path"
              class="group-link" :class="{ active: route.path === feature.path }"
              :data-testid="`nav-feature-${feature.id}`"
            >
              <AppIcon :name="feature.icon" :size="16" /><span>{{ feature.name }}</span>
            </RouterLink>
          </div>
        </Transition>
      </div>
    </nav>

    <div class="sidebar-note">
      <AppIcon name="sparkles" :size="18" />
      <p>不必有用，<br />开心就很好。</p>
      <span>JUST FOR FUN</span>
    </div>

    <div class="sidebar-footer">
      <button class="icon-button theme-button" type="button" :aria-label="app.theme === 'light' ? '切换深色主题' : '切换亮色主题'" @click="app.toggleTheme">
        <AppIcon :name="app.theme === 'light' ? 'moon' : 'sun'" />
      </button>
      <button class="icon-button mute-button" type="button" :aria-label="app.muted ? '开启声音' : '全局静音'" :aria-pressed="app.muted" @click="app.toggleMuted">
        <AppIcon :name="app.muted ? 'mute' : 'volume'" />
      </button>
      <button class="settings-button" type="button" @click="emit('settings')">
        <AppIcon name="settings" /><span>设置</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar { position: fixed; inset: 0 auto 0 0; width: var(--sidebar-width); padding: 30px 20px 22px; display: flex; flex-direction: column; overflow-y: auto; background: var(--sidebar-bg); border-right: 1px solid var(--line); z-index: 20; }
.brand { display: flex; align-items: center; gap: 12px; padding: 0 10px; flex-shrink: 0; color: var(--text); text-decoration: none; }
.brand-mark { width: 44px; height: 44px; display: grid; place-items: center; color: var(--on-accent); background: var(--primary); border-radius: 14px 14px 14px 5px; transform: rotate(-4deg); box-shadow: 0 6px 14px color-mix(in srgb, var(--primary) 24%, transparent); }
.brand strong { display: block; font-size: 23px; letter-spacing: -1px; }.brand strong span { color: var(--coral); }.brand small { display: block; margin-top: 2px; color: var(--muted); font-size: 11px; letter-spacing: 3px; }
.nav-links { display: grid; flex-shrink: 0; gap: 7px; margin-top: 36px; }
.nav-link { position: relative; display: flex; align-items: center; gap: 13px; min-height: 48px; padding: 0 14px; color: var(--muted); border-radius: 14px; text-decoration: none; font-size: 14px; font-weight: 650; transition: color .18s, background .18s, transform .18s; }
.nav-link:hover { color: var(--text); background: var(--surface-hover); transform: translateX(2px); }.nav-link.active { color: var(--primary); background: var(--primary-soft); }.nav-link i { width: 5px; height: 5px; margin-left: auto; border-radius: 50%; background: transparent; }.nav-link.active i { background: var(--primary); }
.desktop-feature-nav { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--line); }
.feature-nav-group + .feature-nav-group { margin-top: 5px; }
.group-toggle { width: 100%; min-height: 38px; padding: 0 12px; display: flex; align-items: center; gap: 7px; color: var(--muted); background: transparent; border: 0; border-radius: 10px; cursor: pointer; font-size: 12px; font-weight: 600; }
.group-toggle:hover { color: var(--text); background: var(--surface-hover); }.group-toggle small { min-width: 18px; font-size: 10px; }.group-toggle .app-icon { margin-left: auto; transition: transform var(--motion-fast); }.group-toggle .opened { transform: rotate(90deg); }
.group-links { padding: 3px 0 5px 12px; display: grid; gap: 2px; transform-origin: top; }
.group-link { min-height: 33px; padding: 5px 9px; display: flex; align-items: center; gap: 9px; color: var(--muted); border-radius: 9px; text-decoration: none; font-size: 12px; }
.group-link:hover { color: var(--text); background: var(--surface-hover); }.group-link.active { color: var(--primary); background: var(--primary-soft); }
.nav-expand-enter-active, .nav-expand-leave-active { transition: opacity var(--motion-fast), transform var(--motion-fast); }.nav-expand-enter-from, .nav-expand-leave-to { opacity: 0; transform: translateY(-5px); }
.sidebar-note { margin: auto 8px 24px; padding: 19px; flex-shrink: 0; color: var(--primary); background: var(--primary-soft); border: 1px dashed color-mix(in srgb, var(--primary) 28%, transparent); border-radius: 18px; transform: rotate(-1deg); }
.sidebar-note p { margin: 10px 0; color: var(--text); font-size: 15px; font-weight: 700; line-height: 1.7; }.sidebar-note span { font-size: 9px; font-weight: 800; letter-spacing: 2px; opacity: .65; }
.sidebar-footer { display: flex; align-items: center; flex-shrink: 0; gap: 7px; }.settings-button { margin-left: auto; display: flex; align-items: center; gap: 7px; padding: 9px 11px; color: var(--muted); background: transparent; border: 0; border-radius: 10px; cursor: pointer; }.settings-button:hover { color: var(--text); background: var(--surface-hover); }.settings-button span { font-size: 12px; }
@media (max-height: 760px) and (min-width: 761px) { .sidebar-note { display: none; } }
@media (max-width: 760px) {
  .sidebar { inset: auto 12px calc(10px + env(safe-area-inset-bottom)); width: auto; height: 66px; padding: 7px 10px; flex-direction: row; align-items: center; overflow: visible; background: color-mix(in srgb, var(--surface) 82%, transparent); border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); border-radius: 22px; box-shadow: 0 12px 36px #2b214124; backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); }
  .brand, .sidebar-note, .theme-button, .mute-button, .desktop-feature-nav { display: none; }
  .nav-links { display: flex; flex: 1; justify-content: space-around; gap: 2px; margin: 0; }
  .nav-link { min-width: 62px; min-height: 50px; padding: 5px 9px; flex-direction: column; justify-content: center; gap: 3px; font-size: 10px; border-radius: 15px; }.nav-link span { font-size: 10px; }.nav-link:hover { transform: none; }.nav-link i { display: none; }
  .sidebar-footer { margin: 0; }.settings-button { width: 54px; height: 50px; margin: 0; padding: 5px; flex-direction: column; justify-content: center; gap: 3px; }.settings-button span { font-size: 10px; }
}
</style>