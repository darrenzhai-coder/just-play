<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import {
  appendAnswerHistory, isAnswerBookData, pickAnswer, type AnswerBookData, type AnswerRecord,
} from '../../modules/answerBook'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { readStorage } from '../../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

const app = useAppStore()
const saved = readStorage<AnswerBookData>('answer-book', { history: [] }, isAnswerBookData)
const history = ref<AnswerRecord[]>(saved.history.map((record) => ({ ...record })))
const question = ref('')
const currentQuestion = ref('')
const currentAnswer = ref('')
const isOpening = ref(false)
const canOpen = computed(() => question.value.trim().length > 0 && !isOpening.value)
let openTimer: ReturnType<typeof setTimeout> | undefined

watch(history, (value) => writeStorage('answer-book', { history: value }), { deep: true })

function openBook(): void {
  if (!canOpen.value) return
  if (openTimer !== undefined) clearTimeout(openTimer)
  currentQuestion.value = question.value.trim()
  currentAnswer.value = ''
  isOpening.value = true
  if (!app.muted) soundPlayer.play('page')
  vibrate(8, app.featureSettings.haptics)
  openTimer = setTimeout(() => {
    const answer = pickAnswer()
    currentAnswer.value = answer
    history.value = appendAnswerHistory(
      history.value, currentQuestion.value, answer, Date.now(), crypto.randomUUID(),
    )
    if (!app.muted) soundPlayer.play('reveal')
    vibrate([10, 30, 15], app.featureSettings.haptics)
    isOpening.value = false
    openTimer = undefined
  }, 700)
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

onBeforeUnmount(() => {
  if (openTimer !== undefined) clearTimeout(openTimer)
})
</script>

<template>
  <FeaturePage>
    <div class="answer-intro">
      <div>
        <span>WHISPERS BETWEEN PAGES</span>
        <h2>有些答案，翻一页就知道。</h2>
        <p>认真想一个问题，把剩下的交给书。</p>
      </div>
      <span class="answer-edition">口袋珍藏版</span>
    </div>

    <div class="answer-layout">
      <section class="question-panel" aria-labelledby="question-title">
        <span class="step-label">01 / 想一个问题</span>
        <h3 id="question-title">把犹豫，轻轻放进书里。</h3>
        <form @submit.prevent="openBook">
          <label for="answer-question">你的问题</label>
          <textarea
            id="answer-question" v-model="question" rows="3" maxlength="80"
            placeholder="比如：这个周末，要不要出去走走？"
            :disabled="isOpening" data-testid="answer-question"
          />
          <div class="question-meta"><span>问题只保存在这台设备上</span><span>{{ question.length }} / 80</span></div>
          <button class="button open-book" type="submit" :disabled="!canOpen" data-testid="open-answer">
            <AppIcon name="book" :size="19" />{{ isOpening ? '正在翻页…' : currentAnswer ? '再翻一页' : '翻开答案' }}
          </button>
        </form>
        <p class="answer-note"><AppIcon name="sparkles" :size="15" />答案是生活的小提示，不是必须遵守的规则。</p>
      </section>

      <section class="book-stage" :class="{ opening: isOpening, revealed: currentAnswer }" aria-label="答案之书翻阅区">
        <div class="book">
          <div class="book-spine" aria-hidden="true" />
          <div class="book-page">
            <span class="book-kicker">THE BOOK OF ANSWERS</span>
            <AppIcon class="book-sparkle" name="sparkles" :size="22" />
            <p v-if="currentQuestion" class="book-question">“{{ currentQuestion }}”</p>
            <strong data-testid="answer-result">
              {{ isOpening ? '书页沙沙作响…' : currentAnswer || '心里想着问题，再翻开我' }}
            </strong>
            <small>{{ isOpening ? '寻找那一页' : currentAnswer ? '愿这一句，刚好帮到你' : '答案之书' }}</small>
          </div>
        </div>
      </section>
    </div>

    <section class="answer-history" aria-labelledby="answer-history-title">
      <div class="history-heading">
        <h3 id="answer-history-title"><AppIcon name="clock" :size="18" />最近翻到的答案 <span>最多保留 6 次</span></h3>
        <button v-if="history.length" type="button" data-testid="clear-answers" @click="history = []">
          <AppIcon name="trash" :size="15" />清空
        </button>
      </div>
      <ol v-if="history.length" data-testid="answer-history">
        <li v-for="(record, index) in history" :key="record.id">
          <span class="history-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <div><strong>{{ record.question }}</strong><p>{{ record.answer }}</p></div>
          <time :datetime="new Date(record.createdAt).toISOString()">{{ formatDate(record.createdAt) }}</time>
        </li>
      </ol>
      <div v-else class="history-empty"><AppIcon name="book" :size="20" />还没有翻阅记录，第一页会写什么呢？</div>
    </section>
  </FeaturePage>
</template>

<style scoped>
.answer-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }
.answer-intro > div > span { color: var(--primary); font-size: 9px; font-weight: 850; letter-spacing: 2px; }
.answer-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }
.answer-intro p { margin: 0; color: var(--muted); font-size: 12px; }
.answer-edition { padding: 8px 11px; color: var(--coral); border: 1px solid var(--coral); border-radius: 50%; font-size: 10px; transform: rotate(7deg); }
.answer-layout { display: grid; grid-template-columns: minmax(280px, .85fr) minmax(0, 1.15fr); gap: 20px; }
.question-panel { padding: 28px; background: var(--surface); border: 1px solid var(--line); border-radius: 23px; }
.step-label { color: var(--coral); font-size: 9px; font-weight: 800; letter-spacing: 1.5px; }
.question-panel h3 { margin: 12px 0 28px; font-size: 21px; line-height: 1.45; }
.question-panel label { display: block; margin-bottom: 8px; color: var(--muted); font-size: 11px; }
.question-panel textarea { width: 100%; min-height: 118px; padding: 14px; resize: vertical; color: var(--text); background: var(--surface-hover); border: 1px solid var(--line); border-radius: 14px; outline: none; font: inherit; font-size: 13px; line-height: 1.7; }
.question-panel textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
.question-meta { display: flex; justify-content: space-between; gap: 10px; margin: 8px 1px 20px; color: var(--muted); font-size: 9px; }
.open-book { width: 100%; box-shadow: 0 5px 0 var(--primary-dark); }
.answer-note { display: flex; align-items: flex-start; gap: 6px; margin: 22px 0 0; color: var(--muted); font-size: 10px; line-height: 1.6; }
.answer-note .app-icon { flex: 0 0 auto; color: var(--coral); }
.book-stage { position: relative; min-height: 400px; padding: 30px; display: grid; place-items: center; overflow: hidden; background: var(--primary-soft); border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line)); border-radius: 23px; }
.book-stage::before, .book-stage::after { content: ''; position: absolute; width: 170px; height: 170px; border: 1px dashed color-mix(in srgb, var(--primary) 20%, transparent); border-radius: 50%; }
.book-stage::before { left: -65px; top: -70px; }.book-stage::after { right: -75px; bottom: -80px; }
.book { position: relative; width: min(330px, 92%); filter: drop-shadow(0 18px 16px #30234224); transform: rotate(1.5deg); }
.book-spine { position: absolute; z-index: 2; inset: 0 auto 0 0; width: 20px; background: #514071; border-radius: 7px 0 0 7px; box-shadow: inset -4px 0 7px #251b3a55; }
.book-page { position: relative; min-height: 310px; padding: 30px 30px 28px 42px; display: flex; flex-direction: column; align-items: center; color: #3c3345; background: #fffaf0; border: 1px solid #e7dcc8; border-radius: 6px 17px 17px 6px; text-align: center; transform-origin: left center; }
.book-page::after { content: ''; position: absolute; inset: 0 9px 0 auto; width: 1px; background: #e9dfcf; box-shadow: 3px 0 #f2e9da, 6px 0 #e9dfcf; }
.book-kicker { color: #8a769e; font-size: 8px; font-weight: 800; letter-spacing: 2px; }
.book-sparkle { margin: 25px 0 15px; color: #d27b65; }
.book-question { margin: 0 0 15px; color: #857b88; font-size: 11px; line-height: 1.6; overflow-wrap: anywhere; }
.book-page strong { margin: auto 0; padding: 8px 0 20px; font-family: "STKaiti", "KaiTi", serif; font-size: 27px; line-height: 1.5; overflow-wrap: anywhere; }
.book-page small { margin-top: auto; color: #a0959f; font-size: 9px; letter-spacing: 1px; }
.opening .book-page { animation: turning-page .7s ease-in-out; }.opening .book-sparkle { animation: sparkle-spin .7s linear; }
.opening .book-question { animation: question-out 150ms ease both; }
.revealed .book-page strong { font-weight: 600; animation: answer-reveal 200ms var(--motion-ease) both; }
.revealed .book-page::before { content: ''; position: absolute; z-index: 1; inset: 0; background: linear-gradient(105deg, transparent 30%, #ffffffa0 50%, transparent 70%); opacity: 0; transform: translateX(-100%); pointer-events: none; animation: page-sheen 400ms ease-out 100ms both; }
@keyframes question-out { to { opacity: 0; transform: translateY(-4px); } }
@keyframes answer-reveal { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
@keyframes page-sheen { 0% { opacity: 0; transform: translateX(-100%); } 30% { opacity: .65; } 100% { opacity: 0; transform: translateX(100%); } }
.answer-history { margin-top: 18px; padding: 22px; background: var(--surface); border: 1px solid var(--line); border-radius: 23px; }
.history-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 13px; }
.history-heading h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 13px; }.history-heading h3 .app-icon { color: var(--primary); }.history-heading h3 span { color: var(--muted); font-size: 9px; font-weight: 400; }
.history-heading button { display: flex; align-items: center; gap: 5px; padding: 6px 8px; color: var(--muted); background: transparent; border: 0; border-radius: 7px; font-size: 10px; cursor: pointer; }
.history-heading button:hover { color: var(--danger); background: var(--coral-soft); }
.answer-history ol { margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 22px; list-style: none; }
.answer-history li { min-width: 0; padding: 10px 3px; display: flex; align-items: flex-start; gap: 10px; border-bottom: 1px solid var(--line); }
.history-index { padding-top: 2px; color: var(--coral); font-size: 9px; }.answer-history li > div { min-width: 0; }.answer-history li strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }.answer-history li p { margin: 4px 0 0; color: var(--primary); font-size: 11px; }.answer-history time { margin-left: auto; color: var(--muted); font-size: 9px; white-space: nowrap; }
.history-empty { padding: 16px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--muted); background: var(--surface-hover); border-radius: 11px; font-size: 10px; }
@keyframes turning-page { 0% { transform: perspective(700px) rotateY(0); } 50% { transform: perspective(700px) rotateY(-24deg); } 100% { transform: perspective(700px) rotateY(0); } }
@keyframes sparkle-spin { to { transform: rotate(180deg) scale(1.25); } }
@media (max-width: 780px) { .answer-layout { grid-template-columns: 1fr; }.book-stage { min-height: 365px; }.answer-history ol { grid-template-columns: 1fr; } }
@media (max-width: 480px) { .answer-intro h2 { font-size: 21px; }.answer-edition { display: none; }.question-panel, .answer-history { padding: 18px; }.book-stage { min-height: 340px; padding: 20px 12px; }.book-page { min-height: 290px; padding-inline: 34px 24px; }.book-page strong { font-size: 24px; }.answer-history time { display: none; } }
</style>