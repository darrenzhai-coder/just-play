<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import { useDocumentVisibility } from '../../composables/visibility'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { readStorage } from '../../services/storage'
import { hasStorageError, writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

const app = useAppStore()
const { isVisible } = useDocumentVisibility()
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const totalCount = ref(readStorage('muyu-total', 0, isCount))
const sessionCount = ref(0)
const autoEnabled = ref(false)
const ripples = ref<number[]>([])
let rippleId = 0
let autoTimer: ReturnType<typeof setInterval> | undefined

function strike(): void {
  if (document.hidden) return
  sessionCount.value += 1
  totalCount.value += 1
  writeStorage('muyu-total', totalCount.value)
  if (!app.muted && app.featureSettings.muyuSound) soundPlayer.play('wood')
  if (!autoEnabled.value) vibrate(10, app.featureSettings.haptics)
  const id = ++rippleId
  ripples.value.push(id)
  window.setTimeout(() => { ripples.value = ripples.value.filter((item) => item !== id) }, 650)
}
function stopAuto(): void {
  autoEnabled.value = false
  if (autoTimer !== undefined) clearInterval(autoTimer)
  autoTimer = undefined
}
function startAuto(): void {
  if (autoTimer !== undefined) clearInterval(autoTimer)
  autoEnabled.value = true
  autoTimer = setInterval(strike, app.featureSettings.muyuInterval)
}
function onSpace(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  if (event.code !== 'Space' || target?.matches('input, textarea, select, [contenteditable="true"]')) return
  if (target?.matches('button') && target.dataset.testid !== 'muyu-hit') return
  event.preventDefault()
  if (!event.repeat) strike()
}
watch(isVisible, (visible) => { if (!visible) stopAuto() })
watch(() => app.featureSettings.muyuInterval, () => { if (autoEnabled.value) startAuto() })
onMounted(() => window.addEventListener('keydown', onSpace))
onBeforeUnmount(() => {
  stopAuto()
  window.removeEventListener('keydown', onSpace)
})
</script>

<template>
  <FeaturePage>
    <div class="muyu-layout">
      <section class="muyu-stage" aria-label="电子木鱼游戏区">
        <div class="muyu-copy"><span>ONE KNOCK, ONE SIGH</span><h2>敲走烦恼，功德 +1</h2><p>点击木鱼，或者轻敲空格</p></div>
        <div class="muyu-scene" :class="{ striking: ripples.length > 0 }">
          <span v-for="ripple in ripples" :key="ripple" class="sound-ripple" />
          <button class="muyu-button" type="button" aria-label="敲击木鱼" data-testid="muyu-hit" @click="strike">
            <svg viewBox="0 0 260 190" role="img" aria-label="一只圆润的木鱼">
              <path d="M46 132C26 69 77 29 135 35c61 6 99 54 79 112-12 35-156 32-168-15Z" fill="currentColor" />
              <path d="M65 126c30-22 95-26 135 1-9 30-123 34-135-1Z" fill="#643d2e" />
              <path d="M84 119c23-15 64-18 95-2-29-5-66 0-95 12Z" fill="#3d2925" />
              <path d="M73 76c25-30 73-36 107-12" fill="none" stroke="#d89967" stroke-width="7" stroke-linecap="round" opacity=".65" />
              <path d="m178 38 42-27M190 54l42-27" fill="none" stroke="#79503a" stroke-width="12" stroke-linecap="round" />
              <path d="m214 7 22 20-13 13-22-20Z" fill="#a76c47" />
            </svg>
            <span class="hit-label">敲一下</span>
          </button>
        </div>
        <div class="muyu-counts" aria-live="polite">
          <div><span>本次</span><strong class="number-pulse" :key="sessionCount" data-testid="session-count">{{ sessionCount }}</strong><button type="button" aria-label="重置本次计数" title="重置本次" @click="sessionCount = 0"><AppIcon name="reset" :size="15" /></button></div>
          <i />
          <div><span>累计功德</span><strong data-testid="total-count">{{ totalCount }}</strong><small>{{ hasStorageError ? '保存失败' : '已保存' }}</small></div>
        </div>
      </section>
      <aside class="muyu-controls">
        <div class="control-heading"><AppIcon name="settings" :size="18" /><h3>木鱼小设置</h3></div>
        <div class="control-row"><div><strong>敲击音效</strong><p>遵循全局静音</p></div><button class="switch" type="button" role="switch" aria-label="木鱼音效" :aria-checked="app.featureSettings.muyuSound" @click="app.updateFeatureSettings({ muyuSound: !app.featureSettings.muyuSound })"><span /></button></div>
        <div class="auto-control">
          <div class="control-row"><div><strong>自动敲击</strong><p>静一静，让木鱼自己忙</p></div><button class="switch" type="button" role="switch" aria-label="自动敲击" :aria-checked="autoEnabled" data-testid="auto-muyu" @click="autoEnabled ? stopAuto() : startAuto()"><span /></button></div>
          <label for="muyu-interval">每 {{ (app.featureSettings.muyuInterval / 1000).toFixed(1) }} 秒敲一下</label>
          <input id="muyu-interval" type="range" min="300" max="3000" step="100" :value="app.featureSettings.muyuInterval" :disabled="autoEnabled" @input="app.updateFeatureSettings({ muyuInterval: Number(($event.target as HTMLInputElement).value) })" />
          <div class="range-labels"><span>快一点</span><span>慢一点</span></div>
        </div>
        <div class="quiet-note"><AppIcon name="moon" :size="18" /><p>离开页面或切换标签页，<br />自动敲击会安静停下。</p></div>
      </aside>
    </div>
  </FeaturePage>
</template>

<style scoped>
.muyu-layout { display: grid; grid-template-columns: minmax(0, 1fr) 270px; gap: 20px; }
.muyu-stage { position: relative; min-height: 545px; padding: 30px; display: flex; flex-direction: column; align-items: center; overflow: hidden; background: var(--coral-soft); border: 1px solid color-mix(in srgb, var(--coral) 16%, var(--line)); border-radius: 28px; }
.muyu-stage::after { content: ''; position: absolute; width: 340px; height: 340px; top: 130px; border: 1px solid color-mix(in srgb, var(--coral) 14%, transparent); border-radius: 50%; box-shadow: 0 0 0 45px color-mix(in srgb, var(--coral) 4%, transparent), 0 0 0 90px color-mix(in srgb, var(--coral) 3%, transparent); pointer-events: none; }
.muyu-copy { position: relative; z-index: 2; text-align: center; }.muyu-copy > span { color: var(--coral); font-size: 8px; font-weight: 850; letter-spacing: 2px; }.muyu-copy h2 { margin: 7px 0; font-size: 24px; }.muyu-copy p { margin: 0; color: var(--muted); font-size: 11px; }
.muyu-scene { position: relative; z-index: 2; width: 280px; height: 260px; margin-top: 5px; display: grid; place-items: center; }
.muyu-button { position: relative; width: 250px; padding: 0; color: #a96f4c; background: transparent; border: 0; filter: drop-shadow(0 14px 8px #734b3630); cursor: pointer; transition: transform .08s; }
.muyu-button:hover { transform: scale(1.025); }.muyu-button:active, .striking .muyu-button { transform: scale(.94); }.muyu-button svg { display: block; width: 100%; }
.hit-label { position: absolute; left: 50%; bottom: 23px; transform: translateX(-50%); color: #e8b28c; font-size: 10px; letter-spacing: 2px; }
.sound-ripple { position: absolute; z-index: -1; width: 150px; height: 150px; border: 2px solid var(--coral); border-radius: 50%; animation: ripple .65s ease-out both; }
.muyu-counts { position: relative; z-index: 2; display: flex; align-items: center; gap: 35px; margin-top: auto; }
.muyu-counts > div { display: grid; grid-template-columns: auto auto; align-items: center; column-gap: 12px; }.muyu-counts span { color: var(--muted); font-size: 11px; }.muyu-counts strong { grid-row: 1 / 3; grid-column: 2; color: var(--coral); font-size: 35px; line-height: 1; font-variant-numeric: tabular-nums; }.muyu-counts button { width: 25px; height: 25px; padding: 0; display: grid; place-items: center; color: var(--muted); background: transparent; border: 0; border-radius: 6px; cursor: pointer; }.muyu-counts button:hover { background: var(--surface); }.muyu-counts small { color: var(--muted); font-size: 9px; }.muyu-counts > i { width: 1px; height: 38px; background: color-mix(in srgb, var(--coral) 20%, transparent); }
.muyu-controls { padding: 23px; background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow-sm); }
.control-heading { display: flex; align-items: center; gap: 8px; color: var(--coral); padding-bottom: 18px; border-bottom: 1px solid var(--line); }.control-heading h3 { margin: 0; color: var(--text); font-size: 14px; }
.control-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 20px 0; }.control-row strong { font-size: 12px; }.control-row p { margin: 4px 0 0; color: var(--muted); font-size: 9px; }
.switch { width: 42px; height: 24px; padding: 3px; flex: 0 0 auto; background: var(--line-strong); border: 0; border-radius: 20px; cursor: pointer; }.switch span { display: block; width: 18px; height: 18px; background: #fff; border-radius: 50%; transition: transform .2s; }.switch[aria-checked='true'] { background: var(--coral); }.switch[aria-checked='true'] span { transform: translateX(18px); }
.auto-control { padding-top: 4px; border-top: 1px solid var(--line); }.auto-control label { display: block; margin-top: 4px; font-size: 11px; font-weight: 700; }.auto-control input { width: 100%; margin: 17px 0 7px; accent-color: var(--coral); }.range-labels { display: flex; justify-content: space-between; color: var(--muted); font-size: 9px; }
.quiet-note { margin-top: 28px; padding: 14px; display: flex; gap: 9px; color: var(--coral); background: var(--coral-soft); border-radius: 13px; }.quiet-note p { margin: 0; color: var(--muted); font-size: 10px; line-height: 1.7; }
@keyframes ripple { from { opacity: .55; transform: scale(.6); } to { opacity: 0; transform: scale(1.8); } }
@media (max-width: 850px) { .muyu-layout { grid-template-columns: 1fr; }.muyu-stage { min-height: 510px; }.muyu-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 0 25px; }.control-heading { grid-column: 1 / -1; }.auto-control { border-top: 0; }.quiet-note { grid-column: 1 / -1; margin-top: 10px; } }
@media (max-width: 500px) { .muyu-stage { min-height: 480px; padding: 24px 12px; }.muyu-scene { width: 250px; height: 245px; }.muyu-button { width: 230px; }.muyu-controls { display: block; padding: 20px; }.auto-control { border-top: 1px solid var(--line); }.muyu-copy h2 { font-size: 21px; }.muyu-counts { gap: 24px; } }
</style>