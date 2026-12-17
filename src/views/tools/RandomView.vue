<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import {
  appendHistory, drawOption, isRandomData, validateOptions,
  type DrawRecord, type RandomData,
} from '../../modules/randomDecision'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { readStorage } from '../../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

const app = useAppStore()
const defaults: RandomData = { options: ['火锅', '寿司', '麻辣烫', '沙拉'], history: [] }
const saved = readStorage<RandomData>('random', defaults, isRandomData)
const options = ref([...saved.options])
const history = ref<DrawRecord[]>(saved.history.map((item) => ({ ...item })).slice(0, 20))
const newOption = ref('')
const inputError = ref('')
const result = ref('')
const displayOption = ref('今天，听谁的？')
const isDrawing = ref(false)
let shuffleTimer: ReturnType<typeof setInterval> | undefined
let resultTimer: ReturnType<typeof setTimeout> | undefined
const optionError = computed(() => validateOptions(options.value))

watch([options, history], () => {
  writeStorage('random', { options: options.value, history: history.value })
}, { deep: true })
function addOption(): void {
  const value = newOption.value.trim()
  if (!value) { inputError.value = '先输入一个非空选项'; return }
  if (options.value.some((option) => option.trim().toLocaleLowerCase() === value.toLocaleLowerCase())) {
    inputError.value = '这个选项已经存在啦'; return
  }
  if (options.value.length >= 30) { inputError.value = '最多添加 30 个选项'; return }
  options.value.push(value)
  newOption.value = ''
  inputError.value = ''
}
function removeOption(index: number): void {
  options.value.splice(index, 1)
  inputError.value = ''
}
function clearTimers(): void {
  if (shuffleTimer !== undefined) clearInterval(shuffleTimer)
  if (resultTimer !== undefined) clearTimeout(resultTimer)
  shuffleTimer = undefined
  resultTimer = undefined
}
function draw(): void {
  if (isDrawing.value || optionError.value) return
  clearTimers()
  isDrawing.value = true
  result.value = ''
  if (!app.muted) soundPlayer.play('rattle')
  vibrate(8, app.featureSettings.haptics)
  const candidates = options.value.map((option) => option.trim())
  let index = 0
  displayOption.value = candidates[0] ?? '…'
  shuffleTimer = setInterval(() => {
    index = (index + 1) % candidates.length
    displayOption.value = candidates[index] ?? '…'
  }, 75)
  resultTimer = setTimeout(() => {
    clearTimers()
    const picked = drawOption(options.value)
    if (picked) {
      result.value = picked
      displayOption.value = picked
      history.value = appendHistory(history.value, picked, Date.now(), crypto.randomUUID())
      if (!app.muted) soundPlayer.play('reveal')
      vibrate(10, app.featureSettings.haptics)
    }
    isDrawing.value = false
  }, 900)
}
function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}
onBeforeUnmount(clearTimers)
</script>

<template>
  <FeaturePage>
    <div class="tool-intro"><div><span>LET FATE DECIDE</span><h2>纠结到此为止。</h2><p>交给随机，然后愉快地接受答案。</p></div><span class="option-count">{{ options.length }} 个选项</span></div>
    <div class="random-layout">
      <section class="options-panel" aria-labelledby="options-title">
        <div class="panel-heading"><h3 id="options-title"><AppIcon name="note" :size="18" />我的选项</h3><span>点击内容即可编辑</span></div>
        <div class="option-list">
          <div v-for="(_, index) in options" :key="index" class="option-row"><span class="option-number">{{ String(index + 1).padStart(2, '0') }}</span><input v-model="options[index]" class="option-input" maxlength="100" :aria-label="`选项 ${index + 1}`" :disabled="isDrawing" /><button class="icon-button" type="button" :aria-label="`删除选项 ${index + 1}`" :disabled="isDrawing" @click="removeOption(index)"><AppIcon name="close" :size="17" /></button></div>
        </div>
        <p v-if="optionError" class="field-error" role="alert" data-testid="option-error">{{ optionError }}</p>
        <form class="add-option" @submit.prevent="addOption"><input v-model="newOption" class="field" maxlength="100" placeholder="再加一个选项…" aria-label="新选项" :disabled="isDrawing" /><button class="button button-secondary" type="submit" :disabled="isDrawing" data-testid="add-option"><AppIcon name="plus" :size="17" />添加</button></form>
        <p v-if="inputError" class="field-error" role="alert">{{ inputError }}</p>
        <p class="options-hint">至少两个不同的非空选项，最多 30 个。</p>
      </section>
      <section class="draw-panel" :class="{ drawing: isDrawing, 'has-result': result }" aria-labelledby="draw-title">
        <span class="draw-kicker">THE ANSWER IS</span><h3 id="draw-title" class="sr-only">抽取结果</h3>
        <div class="decision-orbit" aria-hidden="true"><i /><i /><i /></div>
        <div class="draw-result" aria-live="polite" data-testid="draw-result"><span v-if="result" class="result-label">就决定是</span><strong :class="{ placeholder: !result && !isDrawing }">{{ displayOption }}</strong><span v-if="result" class="result-label">啦！</span></div>
        <button class="button draw-button" type="button" :disabled="isDrawing || Boolean(optionError)" data-testid="draw-button" @click="draw"><AppIcon name="random" :size="19" />{{ isDrawing ? '正在纠结…' : result ? '再抽一次' : '帮我决定' }}</button><small>{{ isDrawing ? '好答案正在路上' : '每次抽取都是独立随机' }}</small>
      </section>
    </div>
    <section class="history-panel" aria-labelledby="history-title">
      <div class="panel-heading"><h3 id="history-title"><AppIcon name="clock" :size="18" />最近决定 <span>最多保留 20 条</span></h3><button v-if="history.length" type="button" data-testid="clear-history" @click="history = []"><AppIcon name="trash" :size="15" />清空历史</button></div>
      <ol v-if="history.length" class="history-list" data-testid="history-list"><li v-for="(record, index) in history" :key="record.id"><span>{{ index + 1 }}</span><strong>{{ record.result }}</strong><time :datetime="new Date(record.createdAt).toISOString()">{{ formatTime(record.createdAt) }}</time></li></ol>
      <div v-else class="history-empty"><AppIcon name="random" :size="20" /><span>还没有抽取记录，第一个决定会是什么？</span></div>
    </section>
  </FeaturePage>
</template>

<style scoped>
.tool-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }.tool-intro > div > span { color: var(--primary); font-size: 9px; font-weight: 850; letter-spacing: 2px; }.tool-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }.tool-intro p { margin: 0; color: var(--muted); font-size: 12px; }.option-count { padding: 8px 11px; color: var(--primary); background: var(--primary-soft); border-radius: 10px; font-size: 10px; }
.random-layout { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(280px, .95fr); gap: 19px; }.options-panel, .history-panel { padding: 22px; background: var(--surface); border: 1px solid var(--line); border-radius: 23px; }.panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }.panel-heading h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 13px; }.panel-heading h3 :deep(.app-icon) { color: var(--primary); }.panel-heading > span, .panel-heading h3 span { color: var(--muted); font-size: 9px; font-weight: 400; }
.option-list { display: grid; gap: 7px; max-height: 300px; overflow-y: auto; }.option-row { display: flex; align-items: center; gap: 9px; padding: 3px 4px 3px 11px; background: var(--surface-hover); border: 1px solid transparent; border-radius: 11px; }.option-row:focus-within { border-color: var(--primary); }.option-number { color: var(--muted); font-size: 9px; font-variant-numeric: tabular-nums; }.option-input { min-width: 0; height: 36px; flex: 1; color: var(--text); background: transparent; border: 0; outline: none; font-size: 12px; }.option-row .icon-button { width: 31px; height: 31px; }
.add-option { display: flex; gap: 8px; margin-top: 14px; }.add-option .field { min-width: 0; font-size: 11px; }.add-option .button { flex: 0 0 auto; }.options-hint { margin: 12px 0 0; color: var(--muted); font-size: 9px; }
.draw-panel { position: relative; min-height: 390px; padding: 25px; display: flex; flex-direction: column; align-items: center; overflow: hidden; background: var(--primary-soft); border: 1px solid color-mix(in srgb, var(--primary) 17%, var(--line)); border-radius: 23px; text-align: center; }.draw-kicker { position: relative; z-index: 1; color: var(--primary); font-size: 8px; font-weight: 850; letter-spacing: 2.5px; }.decision-orbit { position: absolute; width: 240px; height: 240px; top: 50px; border: 1px dashed color-mix(in srgb, var(--primary) 22%, transparent); border-radius: 50%; }.decision-orbit i { position: absolute; width: 12px; height: 12px; background: var(--coral); border: 3px solid var(--surface); border-radius: 50%; }.decision-orbit i:nth-child(1) { top: 17px; left: 45px; }.decision-orbit i:nth-child(2) { right: -5px; top: 110px; background: var(--mint); }.decision-orbit i:nth-child(3) { bottom: 5px; left: 58px; background: var(--primary); }.drawing .decision-orbit { animation: orbit-spin 1s linear infinite; }
.draw-result { position: relative; z-index: 1; min-height: 195px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; gap: 5px; }.draw-result strong { max-width: 100%; color: var(--primary); font-size: clamp(25px, 3vw, 35px); line-height: 1.35; overflow-wrap: anywhere; }.draw-result strong.placeholder { color: color-mix(in srgb, var(--primary) 55%, transparent); font-size: 22px; }.result-label { color: var(--muted); font-size: 12px; }.drawing .draw-result strong { animation: result-pulse .15s alternate infinite; }
.draw-result::after { content: ''; position: absolute; inset: 12px -8px; border: 2px solid var(--primary-vivid); border-radius: 18px; opacity: 0; pointer-events: none; }
.has-result .draw-result strong { animation: decision-stop 250ms var(--motion-spring); }
.has-result .draw-result::after { animation: decision-flash 450ms ease-out; }
@keyframes decision-stop { from { transform: scale(1.08); } to { transform: scale(1); } }
@keyframes decision-flash { 0%, 100% { opacity: 0; } 35% { opacity: .75; } }
.draw-button { position: relative; z-index: 1; min-width: 150px; box-shadow: 0 5px 0 var(--primary-dark); }.draw-panel > small { position: relative; z-index: 1; margin-top: 14px; color: var(--muted); font-size: 9px; }
.history-panel { margin-top: 18px; }.panel-heading button { display: flex; align-items: center; gap: 5px; padding: 6px 8px; color: var(--muted); background: transparent; border: 0; border-radius: 7px; font-size: 10px; cursor: pointer; }.panel-heading button:hover { color: var(--danger); background: var(--coral-soft); }.history-list { margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px 20px; list-style: none; }.history-list li { min-width: 0; padding: 8px 4px; display: flex; align-items: center; gap: 9px; border-bottom: 1px solid var(--line); }.history-list li > span { color: var(--muted); font-size: 9px; }.history-list strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }.history-list time { margin-left: auto; color: var(--muted); font-size: 9px; }.history-empty { padding: 15px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--muted); background: var(--surface-hover); border-radius: 10px; font-size: 10px; }
@keyframes orbit-spin { to { transform: rotate(360deg); } }@keyframes result-pulse { to { opacity: .55; transform: scale(.96); } }
@media (max-width: 780px) { .random-layout { grid-template-columns: 1fr; }.draw-panel { min-height: 350px; }.draw-result { min-height: 170px; } }
@media (max-width: 480px) { .tool-intro h2 { font-size: 21px; }.options-panel, .history-panel { padding: 17px; }.history-list { grid-template-columns: 1fr; }.draw-panel { min-height: 335px; }.tool-intro p { font-size: 11px; } }
</style>