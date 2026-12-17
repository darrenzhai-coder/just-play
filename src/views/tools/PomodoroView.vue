<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import { useDocumentVisibility } from '../../composables/visibility'
import { appTitle } from '../../config/app'
import {
  isPomodoroSnapshot, isValidMinutes, PomodoroTimer,
  type PomodoroMode, type PomodoroSnapshot,
} from '../../modules/pomodoro'
import { soundPlayer } from '../../services/audio'
import { readStorage } from '../../services/storage'
import { hasStorageError, writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

const app = useAppStore()
const { isVisible } = useDocumentVisibility()
const timer = new PomodoroTimer(app.featureSettings.pomodoroWorkMinutes, app.featureSettings.pomodoroBreakMinutes)
const isSavedTimer = (value: unknown): value is PomodoroSnapshot | null =>
  value === null || isPomodoroSnapshot(value)
const saved = readStorage<PomodoroSnapshot | null>('pomodoro', null, isSavedTimer)
if (saved) timer.restore(saved)
timer.tick(Date.now())
const state = reactive(timer.snapshot())
const workInput = ref(String(app.featureSettings.pomodoroWorkMinutes))
const breakInput = ref(String(app.featureSettings.pomodoroBreakMinutes))
const inputError = ref('')
const phaseMessage = ref(state.status === 'completed' ? '上一个阶段已结束，准备进入下一段吧。' : '')
const notificationStatus = ref<NotificationPermission | 'unsupported'>('Notification' in window ? Notification.permission : 'unsupported')
let clock: ReturnType<typeof setInterval> | undefined
const totalMs = computed(() => state.mode === 'work' ? app.featureSettings.pomodoroWorkMinutes * 60000 : app.featureSettings.pomodoroBreakMinutes * 60000)
const progress = computed(() => Math.min(1, Math.max(0, 1 - state.remainingMs / totalMs.value)))
const timeText = computed(() => {
  const seconds = Math.ceil(state.remainingMs / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
})
const modeName = computed(() => state.mode === 'work' ? '专注' : '休息')

function sync(): void { Object.assign(state, timer.snapshot()) }
function persist(): void { writeStorage('pomodoro', timer.snapshot()) }
function stopClock(): void { if (clock !== undefined) clearInterval(clock); clock = undefined }
function onComplete(withFeedback = true): void {
  stopClock()
  phaseMessage.value = state.mode === 'work' ? '专注结束，辛苦了！起来活动一下吧。' : '休息结束，准备好再专注一会儿了吗？'
  if (withFeedback && !app.muted) soundPlayer.play('success')
  if (withFeedback && notificationStatus.value === 'granted') {
    new Notification('就是玩！番茄钟', { body: phaseMessage.value })
  }
}
function update(): void {
  const wasRunning = state.status === 'running'
  timer.tick(Date.now())
  sync()
  if (wasRunning && state.status === 'completed') onComplete()
  const title = state.status === 'running' || state.status === 'paused' ? `${timeText.value} · ${modeName.value}中` : state.status === 'completed' ? `${modeName.value}结束` : appTitle
  if (document.title !== title) document.title = title
}
function startClock(): void {
  stopClock()
  if (state.status === 'running' && isVisible.value) clock = setInterval(update, 250)
}
function start(): void {
  soundPlayer.unlock()
  if (!timer.start(Date.now())) return
  phaseMessage.value = ''
  sync(); persist(); update(); startClock()
}
function pause(): void {
  if (!timer.pause(Date.now())) return
  sync(); persist(); stopClock(); update()
}
function reset(): void {
  timer.reset(); phaseMessage.value = ''; sync(); persist(); stopClock(); update()
}
function switchMode(mode: PomodoroMode, autoStart = false): void {
  timer.switchMode(mode); phaseMessage.value = ''; sync()
  if (autoStart) start(); else { persist(); stopClock(); update() }
}
function applyDurations(): void {
  const work = Number(workInput.value)
  const rest = Number(breakInput.value)
  if (!isValidMinutes(work) || !isValidMinutes(rest)) { inputError.value = '请输入 1–120 之间的整数分钟数'; return }
  inputError.value = ''
  app.updateFeatureSettings({ pomodoroWorkMinutes: work, pomodoroBreakMinutes: rest })
  timer.configure(work, rest); phaseMessage.value = ''; sync(); persist(); update()
}
async function requestNotifications(): Promise<void> {
  if (!('Notification' in window)) { notificationStatus.value = 'unsupported'; return }
  try { notificationStatus.value = await Notification.requestPermission() } catch { notificationStatus.value = 'unsupported' }
}
watch(isVisible, (visible) => {
  if (!visible) { update(); persist(); stopClock() } else { update(); startClock() }
})
onMounted(async () => {
  await nextTick()
  update()
  startClock()
  if (state.status === 'completed') onComplete(false)
})
onBeforeUnmount(() => { update(); persist(); stopClock(); document.title = appTitle })
</script>

<template>
  <FeaturePage>
    <div class="tool-intro"><div><span>FOCUS A LITTLE</span><h2>一段时间，只做一件事。</h2><p>专注时认真，休息时安心。</p></div><span class="local-badge"><AppIcon :name="hasStorageError ? 'help' : 'check'" :size="15" />{{ hasStorageError ? '更改尚未保存' : '刷新自动恢复' }}</span></div>
    <div class="pomodoro-layout">
      <section class="timer-card" :class="`mode-${state.mode}`">
        <div class="mode-tabs" role="group" aria-label="计时模式"><button type="button" :class="{ active: state.mode === 'work' }" :aria-pressed="state.mode === 'work'" @click="switchMode('work')">专注</button><button type="button" :class="{ active: state.mode === 'break' }" :aria-pressed="state.mode === 'break'" @click="switchMode('break')">休息</button></div>
        <div class="timer-ring">
          <svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="96" class="ring-track" /><circle cx="110" cy="110" r="96" class="ring-value" pathLength="100" :stroke-dasharray="100" :stroke-dashoffset="100 - progress * 100" /></svg>
          <div class="timer-value"><span>{{ state.status === 'running' ? `${modeName}进行中` : state.status === 'paused' ? '已暂停' : state.status === 'completed' ? '阶段结束' : `准备${modeName}` }}</span><strong data-testid="pomodoro-time">{{ timeText }}</strong><small>{{ state.mode === 'work' ? 'KEEP IT SIMPLE' : 'TAKE IT EASY' }}</small></div>
        </div>
        <p v-if="phaseMessage" class="phase-message" role="status" data-testid="phase-message">{{ phaseMessage }}</p>
        <div class="timer-actions">
          <button v-if="state.status !== 'running'" class="button timer-primary" type="button" data-testid="start-pomodoro" @click="start"><AppIcon name="play" :size="18" />{{ state.status === 'paused' ? '继续' : '开始' }}</button>
          <button v-else class="button timer-primary" type="button" data-testid="pause-pomodoro" @click="pause"><AppIcon name="pause" :size="18" />暂停</button>
          <button class="button button-secondary" type="button" data-testid="reset-pomodoro" @click="reset"><AppIcon name="reset" :size="17" />重置</button>
        </div>
        <button v-if="state.status === 'completed'" class="next-phase" type="button" @click="switchMode(state.mode === 'work' ? 'break' : 'work', true)">开始{{ state.mode === 'work' ? '休息' : '专注' }}<AppIcon name="arrow" :size="16" /></button>
      </section>
      <aside class="pomodoro-settings">
        <h3><AppIcon name="settings" :size="18" />时间设置</h3><p>1–120 分钟，修改后从当前阶段重新开始。</p>
        <div class="duration-fields"><label>专注时长<span><input v-model="workInput" type="number" min="1" max="120" step="1" aria-label="专注时长（分钟）" :disabled="state.status === 'running' || state.status === 'paused'" />分钟</span></label><label>休息时长<span><input v-model="breakInput" type="number" min="1" max="120" step="1" aria-label="休息时长（分钟）" :disabled="state.status === 'running' || state.status === 'paused'" />分钟</span></label></div>
        <p v-if="inputError" class="field-error" role="alert">{{ inputError }}</p>
        <button class="button button-secondary apply-button" type="button" :disabled="state.status === 'running' || state.status === 'paused'" @click="applyDurations">应用时长</button>
        <div class="notification-box"><AppIcon name="volume" :size="19" /><div><strong>阶段结束提醒</strong><p>可开启桌面通知；浏览器关闭后无法通知。</p></div></div>
        <button v-if="notificationStatus !== 'granted'" class="notification-button" type="button" :disabled="notificationStatus === 'denied' || notificationStatus === 'unsupported'" @click="requestNotifications">{{ notificationStatus === 'denied' ? '通知已被浏览器拒绝' : notificationStatus === 'unsupported' ? '当前浏览器不支持通知' : '授权桌面通知（可选）' }}</button><span v-else class="notification-ok"><AppIcon name="check" :size="15" />桌面通知已开启</span>
      </aside>
    </div>
  </FeaturePage>
</template>

<style scoped>
.tool-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }.tool-intro > div > span { color: var(--coral); font-size: 9px; font-weight: 850; letter-spacing: 2px; }.tool-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }.tool-intro p { margin: 0; color: var(--muted); font-size: 12px; }.local-badge { display: flex; align-items: center; gap: 5px; padding: 8px 11px; color: var(--mint-dark); background: var(--mint-soft); border-radius: 10px; font-size: 10px; }
.pomodoro-layout { display: grid; grid-template-columns: minmax(0, 1fr) 285px; gap: 20px; }.timer-card { position: relative; min-height: 535px; padding: 24px; display: flex; flex-direction: column; align-items: center; background: var(--coral-soft); border: 1px solid color-mix(in srgb, var(--coral) 15%, var(--line)); border-radius: 28px; }.mode-break { background: var(--mint-soft); border-color: color-mix(in srgb, var(--mint) 20%, var(--line)); }
.mode-tabs { padding: 4px; display: flex; background: color-mix(in srgb, var(--surface) 75%, transparent); border: 1px solid var(--line); border-radius: 12px; }.mode-tabs button { min-width: 78px; padding: 7px 13px; color: var(--muted); background: transparent; border: 0; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; }.mode-tabs button.active { color: var(--coral); background: var(--surface); box-shadow: var(--shadow-sm); }.mode-break .mode-tabs button.active { color: var(--mint-dark); }
.timer-ring { position: relative; width: 255px; height: 255px; margin-top: 16px; }.timer-ring svg { width: 100%; transform: rotate(-90deg); }.timer-ring circle { fill: none; stroke-width: 6; }.ring-track { stroke: color-mix(in srgb, var(--coral) 12%, transparent); }.ring-value { stroke: var(--coral); stroke-linecap: round; transition: stroke-dashoffset .25s linear; }.mode-break .ring-track { stroke: color-mix(in srgb, var(--mint) 14%, transparent); }.mode-break .ring-value { stroke: var(--mint-dark); }
.timer-value { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }.timer-value > span { color: var(--muted); font-size: 11px; }.timer-value strong { margin: 7px 0; color: var(--coral); font-size: 48px; line-height: 1; letter-spacing: -2px; font-variant-numeric: tabular-nums; }.mode-break .timer-value strong { color: var(--mint-dark); }.timer-value small { color: var(--muted); font-size: 7px; font-weight: 800; letter-spacing: 2px; }
.timer-actions { display: flex; gap: 10px; margin-top: 14px; }.timer-primary { min-width: 112px; background: var(--coral); }.mode-break .timer-primary { background: var(--mint-dark); }.phase-message { margin: 5px 0 -5px; color: var(--coral); font-size: 11px; }.next-phase { margin-top: 12px; display: flex; align-items: center; gap: 5px; color: var(--coral); background: transparent; border: 0; font-size: 11px; cursor: pointer; }
.pomodoro-settings { padding: 23px; background: var(--surface); border: 1px solid var(--line); border-radius: 24px; }.pomodoro-settings h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 14px; }.pomodoro-settings > p { margin: 8px 0 20px; color: var(--muted); font-size: 10px; line-height: 1.6; }.duration-fields { display: grid; gap: 13px; }.duration-fields label { display: flex; align-items: center; justify-content: space-between; color: var(--muted); font-size: 11px; }.duration-fields label > span { display: flex; align-items: center; gap: 6px; }.duration-fields input { width: 66px; height: 38px; padding: 6px; color: var(--text); background: var(--surface-hover); border: 1px solid var(--line); border-radius: 9px; text-align: center; }.apply-button { width: 100%; margin-top: 15px; }.notification-box { margin-top: 25px; padding-top: 20px; display: flex; gap: 9px; color: var(--coral); border-top: 1px solid var(--line); }.notification-box strong { color: var(--text); font-size: 11px; }.notification-box p { margin: 5px 0 0; color: var(--muted); font-size: 9px; line-height: 1.6; }.notification-button { width: 100%; margin-top: 12px; padding: 8px; color: var(--primary); background: var(--primary-soft); border: 0; border-radius: 9px; font-size: 10px; cursor: pointer; }.notification-ok { margin-top: 12px; display: flex; align-items: center; gap: 5px; color: var(--mint-dark); font-size: 10px; }
@media (max-width: 850px) { .pomodoro-layout { grid-template-columns: 1fr; }.pomodoro-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 0 22px; }.pomodoro-settings h3, .pomodoro-settings > p { grid-column: 1 / -1; }.notification-box { margin-top: 0; padding-top: 0; border: 0; }.notification-button, .notification-ok { grid-column: 2; }.apply-button { grid-column: 1; } }
@media (max-width: 520px) { .tool-intro h2 { font-size: 21px; }.local-badge { display: none; }.timer-card { min-height: 510px; padding: 20px 12px; }.timer-ring { width: 235px; height: 235px; }.timer-value strong { font-size: 44px; }.pomodoro-settings { display: block; }.notification-box { margin-top: 25px; padding-top: 20px; border-top: 1px solid var(--line); } }
</style>