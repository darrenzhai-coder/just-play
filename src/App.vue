<script setup lang="ts">
import { provide, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from './components/AppIcon.vue'
import AppModal from './components/AppModal.vue'
import AppSidebar from './components/AppSidebar.vue'
import GlobalToast from './components/GlobalToast.vue'
import StorageWarning from './components/StorageWarning.vue'
import { immersiveKey } from './composables/immersive'
import { getFeatureByPath } from './features/registry'
import { useAppStore } from './stores/app'

const route = useRoute()
const app = useAppStore()
const settingsOpen = ref(false)
const clearArmed = ref(false)
const isImmersive = ref(false)
const setImmersive = (value: boolean) => { isImmersive.value = value }
provide(immersiveKey, { isImmersive, setImmersive })

watch(() => route.path, (path) => {
  isImmersive.value = false
  const feature = getFeatureByPath(path)
  if (feature) app.markVisited(feature.id)
}, { immediate: true })
watch(settingsOpen, () => { clearArmed.value = false })

function clearData(): void {
  if (!clearArmed.value) { clearArmed.value = true; return }
  app.clearAllData()
  window.location.reload()
}
</script>

<template>
  <div class="app-shell" :class="{ 'is-immersive': isImmersive }">
    <a class="skip-link" href="#main-content">跳到主要内容</a>
    <AppSidebar v-if="!isImmersive" @settings="settingsOpen = true" />
    <main id="main-content" class="main-content" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition name="route" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </main>

    <GlobalToast />
    <StorageWarning />
    <AppModal :open="settingsOpen" title="游乐场设置" @close="settingsOpen = false">
      <div class="setting-row">
        <div><strong>外观主题</strong><p>选一种看着舒服的颜色</p></div>
        <button class="button button-secondary button-small" type="button" @click="app.toggleTheme">
          <AppIcon :name="app.theme === 'light' ? 'moon' : 'sun'" :size="18" />
          {{ app.theme === 'light' ? '深色' : '亮色' }}
        </button>
      </div>
      <div class="setting-row">
        <div><strong>展示字体</strong><p>本地中文标题字体，关闭后使用系统字体</p></div>
        <button class="switch" type="button" role="switch" :aria-checked="app.featureSettings.displayFont" aria-label="展示字体" data-testid="display-font-toggle" @click="app.updateFeatureSettings({ displayFont: !app.featureSettings.displayFont })">
          <span />
        </button>
      </div>
      <div class="setting-row">
        <div><strong>全局声音</strong><p>关闭后所有游戏保持安静</p></div>
        <button class="switch" type="button" role="switch" :aria-checked="!app.muted" aria-label="全局声音" @click="app.toggleMuted">
          <span />
        </button>
      </div>
      <div class="setting-row">
        <div><strong>轻微震动</strong><p>设备支持时提供触感反馈，独立于声音</p></div>
        <button class="switch" type="button" role="switch" :aria-checked="app.featureSettings.haptics" aria-label="轻微震动" data-testid="haptics-toggle" @click="app.updateFeatureSettings({ haptics: !app.featureSettings.haptics })">
          <span />
        </button>
      </div>
      <div class="data-settings">
        <strong>本地数据</strong>
        <p>收藏、便签、计数和成绩仅保存在当前浏览器。</p>
        <p v-if="clearArmed" class="danger-text" role="alert">确定清除全部本地数据吗？此操作无法撤销。</p>
        <div class="data-actions">
          <button v-if="clearArmed" class="button button-secondary button-small" type="button" @click="clearArmed = false">先保留</button>
          <button class="button button-danger button-small" type="button" @click="clearData">
            <AppIcon name="trash" :size="17" />{{ clearArmed ? '确认全部清除' : '清除本地数据' }}
          </button>
        </div>
      </div>
    </AppModal>
  </div>
</template>

<style scoped>
.main-content { min-height: 100dvh; margin-left: var(--sidebar-width); outline: none; }
.is-immersive .main-content { margin-left: 0; }
.route-enter-active { transition: opacity 180ms ease, transform 180ms var(--motion-ease); }
.route-leave-active { transition: opacity var(--motion-exit) ease, transform var(--motion-exit) var(--motion-ease); }
.route-enter-from { opacity: 0; transform: translateY(4px); }
.route-leave-to { opacity: 0; transform: translateY(-4px); }
.setting-row { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.setting-row strong, .data-settings strong { font-size: 14px; }
.setting-row p, .data-settings p { margin: 5px 0 0; color: var(--muted); font-size: 12px; line-height: 1.6; }
.switch { width: 46px; height: 26px; padding: 3px; flex: 0 0 auto; background: var(--line-strong); border: 0; border-radius: 20px; cursor: pointer; transition: background .2s; }
.switch span { display: block; width: 20px; height: 20px; background: #fff; border-radius: 50%; box-shadow: 0 2px 5px #0002; transition: transform .2s; }
.switch[aria-checked='true'] { background: var(--primary); }
.switch[aria-checked='true'] span { transform: translateX(20px); }
.data-settings { padding-top: 22px; }
.data-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.danger-text { color: var(--danger) !important; }
@media (max-width: 760px) {
  .main-content { margin-left: 0; padding-bottom: 94px; }
  .is-immersive .main-content { padding-bottom: 0; }
}
</style>