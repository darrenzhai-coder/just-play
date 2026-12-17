<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import CelebrationConfetti from '../../components/CelebrationConfetti.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import { useDocumentVisibility } from '../../composables/visibility'
import { ClickerGame } from '../../modules/clicker'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { readStorage } from '../../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

const app = useAppStore()
const { isVisible } = useDocumentVisibility()
const game = new ClickerGame(30)
const board = ref<HTMLElement>()
const state = reactive(game.snapshot())
const highScore = ref(readStorage(
  'clicker-high-score', 0,
  (value): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
))
const target = reactive({ x: 0, y: 0, visible: false })
let clockTimer: ReturnType<typeof setInterval> | undefined
let moveTimer: ReturnType<typeof setInterval> | undefined
let resizeObserver: ResizeObserver | undefined
let finishFeedbackPlayed = false

function sync(): void { Object.assign(state, game.snapshot()) }
function clearTimers(): void {
  if (clockTimer !== undefined) clearInterval(clockTimer)
  if (moveTimer !== undefined) clearInterval(moveTimer)
  clockTimer = undefined
  moveTimer = undefined
}
function moveTarget(): void {
  const element = board.value
  if (!element || state.status !== 'running' || !isVisible.value) return
  const size = window.innerWidth < 500 ? 62 : 72
  const maxX = Math.max(0, element.clientWidth - size)
  const maxY = Math.max(0, element.clientHeight - size)
  target.x = Math.random() * maxX
  target.y = Math.random() * maxY
  target.visible = true
}
function endGame(): void {
  game.tick(Date.now())
  sync()
  if (state.status !== 'finished') return
  clearTimers()
  target.visible = false
  if (state.score > highScore.value) {
    highScore.value = state.score
    writeStorage('clicker-high-score', highScore.value)
  }
  if (!finishFeedbackPlayed) {
    finishFeedbackPlayed = true
    if (!app.muted) soundPlayer.play('finish')
    vibrate([15, 35, 20], app.featureSettings.haptics)
  }
}
function startTimers(): void {
  clearTimers()
  if (state.status !== 'running' || !isVisible.value) return
  clockTimer = setInterval(() => {
    game.tick(Date.now())
    sync()
    if (state.status === 'finished') endGame()
  }, 100)
  moveTimer = setInterval(() => {
    if (state.status !== 'running') return
    game.miss()
    sync()
    moveTarget()
  }, 900)
}
async function startGame(): Promise<void> {
  if (state.status === 'running') return
  clearTimers()
  if (!game.start(Date.now())) return
  finishFeedbackPlayed = false
  sync()
  await nextTick()
  moveTarget()
  startTimers()
}
function hitTarget(): void {
  if (!game.hit(Date.now())) { endGame(); return }
  sync()
  if (!app.muted) soundPlayer.play('hit')
  vibrate(6, app.featureSettings.haptics)
  moveTarget()
}
watch(isVisible, (visible) => {
  if (!visible) { clearTimers(); return }
  game.tick(Date.now())
  sync()
  if (state.status === 'finished') { endGame(); return }
  if (state.status === 'running') { moveTarget(); startTimers() }
})
onMounted(() => {
  resizeObserver = new ResizeObserver(moveTarget)
  if (board.value) resizeObserver.observe(board.value)
})
onBeforeUnmount(() => { clearTimers(); resizeObserver?.disconnect() })
</script>

<template>
  <FeaturePage>
    <div class="clicker-top">
      <div><span class="game-label">THIRTY-SECOND JOY</span><h2>手速开场，烦恼退场。</h2></div>
      <div class="best-score"><AppIcon name="sparkles" :size="17" /><span>历史最高</span><strong data-testid="high-score">{{ highScore }}</strong></div>
    </div>
    <div class="clicker-stats" aria-live="polite">
      <div><span>剩余时间</span><strong class="time" data-testid="clicker-time">{{ Math.ceil(state.remainingMs / 1000) }}<small>s</small></strong></div>
      <div><span>当前得分</span><strong class="number-pulse" :key="state.score" data-testid="clicker-score">{{ state.score }}</strong></div>
      <div><span>当前连击</span><strong class="combo">{{ state.combo }}<small>×</small></strong></div>
      <div><span>最高连击</span><strong>{{ state.maxCombo }}<small>×</small></strong></div>
    </div>
    <div ref="board" class="clicker-board" :class="`status-${state.status}`" data-testid="clicker-board">
      <div class="board-grid" aria-hidden="true" />
      <button v-if="state.status === 'running' && target.visible" class="click-target" type="button" aria-label="点击目标得分" data-testid="click-target" :style="{ transform: `translate(${target.x}px, ${target.y}px)` }" @click="hitTarget"><span /><i /></button>
      <div v-if="state.status === 'idle'" class="game-overlay">
        <span class="overlay-icon"><AppIcon name="clicker" :size="37" /></span><h3>准备好活动手指了吗？</h3><p>30 秒，击中随机出现的小圆靶。<br />连续命中，快乐加倍。</p>
        <button class="button start-button" type="button" data-testid="start-clicker" @click="startGame"><AppIcon name="play" :size="18" />开始挑战</button><small>点击开始后才计时</small>
      </div>
      <div v-if="state.status === 'finished'" class="game-overlay result-overlay" data-testid="clicker-result" aria-live="assertive">
        <CelebrationConfetti :active="state.status === 'finished'" />
        <span class="result-kicker">TIME'S UP!</span><h3>快乐结算</h3><div class="result-score">{{ state.score }}<span>分</span></div><p>本局最高 {{ state.maxCombo }} 连击 · 历史最高 {{ highScore }} 分</p>
        <button class="button start-button" type="button" data-testid="restart-clicker" @click="startGame"><AppIcon name="reset" :size="18" />再玩一次</button>
      </div>
    </div>
    <p class="clicker-tip"><span class="live-dot" />目标每 0.9 秒换位，未命中会中断连击</p>
  </FeaturePage>
</template>

<style scoped>
.game-label { color: var(--mint-dark); font-size: 9px; font-weight: 850; letter-spacing: 2px; }
.clicker-top { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }.clicker-top h2 { margin: 6px 0 0; font-size: 25px; letter-spacing: -1px; }
.best-score { padding: 10px 14px; display: flex; align-items: center; gap: 7px; color: var(--mint-dark); background: var(--mint-soft); border-radius: 12px; }.best-score span { color: var(--muted); font-size: 10px; }.best-score strong { font-size: 19px; }
.clicker-stats { display: grid; grid-template-columns: repeat(4, 1fr); margin-bottom: 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 18px; }
.clicker-stats > div { padding: 13px 20px; display: flex; align-items: center; justify-content: space-between; gap: 10px; border-right: 1px solid var(--line); }.clicker-stats > div:last-child { border: 0; }.clicker-stats span { color: var(--muted); font-size: 10px; }.clicker-stats strong { font-size: 25px; font-variant-numeric: tabular-nums; }.clicker-stats small { margin-left: 2px; color: var(--muted); font-size: 11px; }.clicker-stats .time { color: var(--coral); }.clicker-stats .combo { color: var(--mint-dark); }
.clicker-board { position: relative; height: min(440px, 55dvh); min-height: 350px; overflow: hidden; background: var(--mint-soft); border: 1px solid color-mix(in srgb, var(--mint) 25%, var(--line)); border-radius: 27px; isolation: isolate; }
.board-grid { position: absolute; inset: 0; opacity: .35; background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 34px 34px; mask-image: radial-gradient(circle at center, #000, transparent 85%); }
.click-target { position: absolute; z-index: 3; left: 0; top: 0; width: 72px; height: 72px; padding: 0; background: var(--coral); border: 5px solid var(--surface); border-radius: 50%; box-shadow: 0 6px 0 #b95647, 0 10px 18px #b9564730; cursor: crosshair; will-change: transform; transition: transform .11s ease-out; }
.click-target::before { content: ''; position: absolute; inset: 10px; border: 2px solid #fff9; border-radius: 50%; }.click-target span { position: absolute; inset: 23px; background: #fff; border-radius: 50%; }.click-target i { position: absolute; width: 10px; height: 5px; left: 13px; top: 10px; background: #fff8; border-radius: 50%; transform: rotate(-30deg); }.click-target:hover { filter: brightness(1.06); }.click-target:active { margin-top: 4px; box-shadow: 0 2px 0 #b95647; }
.game-overlay { position: absolute; z-index: 2; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: color-mix(in srgb, var(--mint-soft) 78%, transparent); }
.overlay-icon { width: 76px; height: 76px; display: grid; place-items: center; color: var(--mint-dark); background: var(--surface); border: 1px solid var(--line); border-radius: 25px 25px 25px 8px; box-shadow: var(--shadow-sm); transform: rotate(-5deg); }.game-overlay h3 { margin: 19px 0 8px; font-size: 22px; }.game-overlay p { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.8; }.start-button { margin-top: 22px; background: var(--mint-dark); box-shadow: 0 5px 0 color-mix(in srgb, var(--mint-dark) 65%, #000); }.game-overlay > small { margin-top: 15px; color: var(--muted); font-size: 9px; }
.result-kicker { color: var(--coral); font-size: 9px; font-weight: 900; letter-spacing: 3px; }.result-overlay h3 { margin: 8px 0 0; }.result-score { color: var(--coral); font-size: 65px; font-weight: 900; line-height: 1.2; }.result-score span { margin-left: 5px; font-size: 15px; }.result-overlay .start-button { background: var(--coral); box-shadow: 0 5px 0 #b95647; }
.clicker-tip { display: flex; align-items: center; justify-content: center; gap: 7px; color: var(--muted); font-size: 10px; }.live-dot { width: 6px; height: 6px; background: var(--mint); border-radius: 50%; }
@media (max-width: 650px) { .clicker-top h2 { font-size: 20px; }.best-score span { display: none; }.clicker-stats { grid-template-columns: repeat(2, 1fr); }.clicker-stats > div { padding: 10px 15px; }.clicker-stats > div:nth-child(2) { border-right: 0; }.clicker-stats > div:nth-child(-n+2) { border-bottom: 1px solid var(--line); }.clicker-board { min-height: 360px; height: 48dvh; }.click-target { width: 62px; height: 62px; }.click-target span { inset: 19px; }.game-overlay h3 { font-size: 20px; } }
</style>