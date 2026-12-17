<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import CelebrationConfetti from '../../components/CelebrationConfetti.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import { countPopped, createBubbleSheet, pressBubble } from '../../modules/bubble'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { useAppStore } from '../../stores/app'

const total = 96
const app = useAppStore()
const bubbles = ref(createBubbleSheet(total))
const isPressing = ref(false)
const showCelebration = ref(false)
const poppedCount = computed(() => countPopped(bubbles.value))
const completed = computed(() => poppedCount.value === total)
let celebrationTimer: ReturnType<typeof setTimeout> | undefined

function press(index: number): void {
  if (!pressBubble(bubbles.value, index)) return
  if (!app.muted) soundPlayer.play('bubble')
  vibrate(8, app.featureSettings.haptics)
}
function startPress(index: number, event: PointerEvent): void {
  if (event.button !== 0 && event.pointerType === 'mouse') return
  isPressing.value = true
  press(index)
}
function movePress(event: PointerEvent): void {
  if (!isPressing.value) return
  const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-bubble-index]')
  const index = Number(element?.getAttribute('data-bubble-index'))
  if (element && Number.isInteger(index)) press(index)
}
function stopPress(): void { isPressing.value = false }
function reset(): void {
  if (celebrationTimer !== undefined) clearTimeout(celebrationTimer)
  celebrationTimer = undefined
  showCelebration.value = false
  bubbles.value = createBubbleSheet(total)
  isPressing.value = false
}
watch(completed, (value) => {
  if (!value || showCelebration.value) return
  if (celebrationTimer !== undefined) clearTimeout(celebrationTimer)
  celebrationTimer = setTimeout(() => {
    showCelebration.value = true
    celebrationTimer = undefined
    if (!app.muted) soundPlayer.play('success')
  }, 80)
})
onMounted(() => {
  window.addEventListener('pointerup', stopPress)
  window.addEventListener('pointercancel', stopPress)
})
onBeforeUnmount(() => {
  if (celebrationTimer !== undefined) clearTimeout(celebrationTimer)
  window.removeEventListener('pointerup', stopPress)
  window.removeEventListener('pointercancel', stopPress)
})
</script>

<template>
  <FeaturePage>
    <div class="game-intro">
      <div><span class="game-label">BUBBLE THERAPY</span><h2>把烦恼，一颗颗捏扁。</h2><p>点一点，或者按住滑过去。</p></div>
      <button class="button button-secondary" type="button" data-testid="reset-bubbles" @click="reset"><AppIcon name="reset" :size="18" />换一张</button>
    </div>
    <div class="bubble-stats">
      <div><strong class="number-pulse" :key="poppedCount" data-testid="bubble-count">{{ poppedCount }}</strong><span>/ {{ total }} 已挤破</span></div>
      <button v-if="showCelebration" class="button button-small replay-badge" type="button" data-testid="replay-bubbles" @click="reset"><AppIcon name="reset" :size="16" />再来一张</button>
      <div v-else class="bubble-progress" role="progressbar" aria-label="挤破进度" :aria-valuenow="poppedCount" :aria-valuemax="total"><span :style="{ width: `${poppedCount / total * 100}%` }" /></div>
    </div>
    <div class="bubble-wrap" :class="{ completed: showCelebration }">
      <div v-if="showCelebration" class="celebration" aria-live="polite">
        <CelebrationConfetti :active="showCelebration" />
        <div><AppIcon name="sparkles" :size="27" /><strong>啵！全部捏完啦</strong><span>烦恼清空，快乐满格。</span></div>
      </div>
      <div class="bubble-sheet" data-testid="bubble-sheet" @pointermove="movePress" @pointerleave="stopPress">
        <button
          v-for="(_, index) in bubbles" :key="index"
          class="bubble" :class="{ popped: bubbles[index] }" type="button"
          :aria-label="`泡泡 ${index + 1}${bubbles[index] ? '，已挤破' : ''}`"
          :aria-pressed="bubbles[index]" :data-bubble-index="index"
          @pointerdown.prevent="startPress(index, $event)" @pointerenter="isPressing && press(index)" @click="press(index)"
        ><span /></button>
      </div>
    </div>
    <p class="keyboard-tip"><kbd>Tab</kbd> 选择泡泡 <kbd>Enter</kbd> 挤破 · 支持按住滑动</p>
  </FeaturePage>
</template>

<style scoped>
.game-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }
.game-label { color: var(--primary); font-size: 9px; font-weight: 850; letter-spacing: 2px; }
.game-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }.game-intro p { margin: 0; color: var(--muted); font-size: 12px; }
.bubble-stats { display: flex; align-items: center; gap: 25px; margin-bottom: 15px; }
.bubble-stats strong { color: var(--primary); font-size: 26px; font-variant-numeric: tabular-nums; }.bubble-stats span { margin-left: 5px; color: var(--muted); font-size: 12px; }
.bubble-progress { flex: 1; max-width: 230px; height: 7px; background: var(--primary-soft); border-radius: 10px; overflow: hidden; }
.bubble-progress span { display: block; height: 100%; margin: 0; background: var(--primary); border-radius: inherit; transition: width .2s; }
.bubble-wrap { position: relative; padding: clamp(15px, 3vw, 32px); background: #dad5f4; border: 1px solid #c9c1e9; border-radius: 28px; box-shadow: inset 0 2px 8px #4e41751a, 0 8px 24px #3929670d; }
:root[data-theme='dark'] .bubble-wrap { background: #363048; border-color: #4a405e; }
.bubble-sheet { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: clamp(5px, 1.1vw, 12px); touch-action: none; user-select: none; }
.bubble { position: relative; aspect-ratio: 1; min-width: 0; padding: 0; background: #f7f5ff; border: 1px solid #c2b9e8; border-radius: 50%; box-shadow: inset 3px 4px 5px #fff, inset -4px -5px 8px #a89bcb70, 0 3px 3px #5c4d8630; cursor: pointer; transition: transform .09s, background .12s, box-shadow .12s; }
.bubble span { position: absolute; width: 25%; height: 18%; left: 23%; top: 18%; background: #ffffffb0; border-radius: 50%; transform: rotate(-35deg); }
.bubble:hover:not(.popped) { transform: scale(1.08); }.bubble:active:not(.popped) { transform: scale(.88); }
.bubble.popped { background: #c7c0df; border-color: #b5accf; box-shadow: inset 3px 4px 7px #8c80ac65, 0 1px 1px #fff7; transform: scale(.88); cursor: default; }
.bubble.popped span { width: 42%; height: 20%; left: 29%; top: 42%; background: #aca2c555; transform: rotate(8deg); }
.celebration { position: absolute; z-index: 5; inset: 0; display: grid; place-items: center; background: color-mix(in srgb, var(--surface) 65%, transparent); border-radius: inherit; backdrop-filter: blur(4px); overflow: hidden; }
.celebration > div { padding: 25px 35px; display: flex; flex-direction: column; align-items: center; gap: 8px; color: var(--primary); background: var(--surface); border: 1px solid var(--line); border-radius: 22px; box-shadow: var(--shadow-md); animation: celebrate-in .4s cubic-bezier(.2,1.6,.4,1); }
.celebration strong { font-size: 20px; }.celebration div span { color: var(--muted); font-size: 12px; }
.confetti { position: absolute; top: -12px; width: 8px; height: 13px; border-radius: 3px; animation: confetti-fall 1.6s ease-in both; }
.keyboard-tip { margin: 15px 0 0; color: var(--muted); text-align: center; font-size: 10px; }.keyboard-tip kbd { padding: 2px 5px; background: var(--surface); border: 1px solid var(--line); border-radius: 5px; }
@keyframes confetti-fall { to { transform: translateY(520px) rotate(420deg); } }
@keyframes celebrate-in { from { opacity: 0; transform: scale(.75); } }
@media (max-width: 700px) { .bubble-sheet { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 7px; }.bubble-wrap { padding: 16px; border-radius: 21px; }.game-intro h2 { font-size: 21px; }.bubble-stats { gap: 15px; } }
@media (max-width: 420px) { .game-intro { align-items: flex-start; }.game-intro p { display: none; }.game-intro .button { min-height: 40px; padding: 0 11px; font-size: 11px; }.bubble-sheet { gap: 6px; }.bubble-wrap { padding: 12px; }.bubble-progress { max-width: 120px; } }
</style>