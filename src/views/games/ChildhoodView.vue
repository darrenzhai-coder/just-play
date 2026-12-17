<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { IconName } from '../../assets/icons'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import CopterToy from '../../components/toys/CopterToy.vue'
import FortuneToy from '../../components/toys/FortuneToy.vue'
import TopToy from '../../components/toys/TopToy.vue'
import {
  emptyPlayCounts, incrementPlayCount, isChildhoodData, pickToyResult, toyIds, toyPlayDurations,
  type ChildhoodData, type PlayCounts, type ToyId,
} from '../../modules/childhood'
import { soundPlayer } from '../../services/audio'
import { vibrate } from '../../services/haptics'
import { readStorage } from '../../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'
import { useAppStore } from '../../stores/app'

interface ToyMeta {
  id: ToyId
  name: string
  icon: IconName
  subtitle: string
  description: string
  action: string
  playing: string
  prompt: string
}

const toys: Record<ToyId, ToyMeta> = {
  copter: {
    id: 'copter', name: '竹蜻蜓', icon: 'copter', subtitle: '掌心一搓，就飞走的夏天',
    description: '那时的天空很低，快乐很轻。双手一搓，就能追着它跑过整条巷子。',
    action: '搓一下，放飞', playing: '竹蜻蜓起飞啦…', prompt: '准备好，把小时候的风叫回来。',
  },
  top: {
    id: 'top', name: '抽陀螺', icon: 'top', subtitle: '转个不停的小快乐',
    description: '一块平地，一群伙伴。谁的陀螺转得久，谁就是今天的小冠军。',
    action: '抽一鞭，转起来', playing: '陀螺越转越快…', prompt: '找块平地，让它再转一个圈。',
  },
  fortune: {
    id: 'fortune', name: '东南西北', icon: 'fortune', subtitle: '折纸里藏着小秘密',
    description: '一张方纸，八个角落。选来选去，最期待的是里面那句悄悄话。',
    action: '翻开一个角', playing: '东南西北，翻一翻…', prompt: '心里选个方向，看看藏着什么。',
  },
}
const toyList = Object.values(toys)
const app = useAppStore()
const route = useRoute()
const requestedToy = route.query.toy
const initialToy: ToyId = requestedToy === 'top' || requestedToy === 'copter' || requestedToy === 'fortune'
  ? requestedToy
  : 'copter'
const saved = readStorage<ChildhoodData>('childhood', { counts: emptyPlayCounts() }, isChildhoodData)
const counts = ref<PlayCounts>({ ...saved.counts })
const selectedToy = ref<ToyId>(initialToy)
const selectedMeta = computed(() => toys[selectedToy.value])
const totalPlays = computed(() => toyIds.reduce((total, toy) => total + counts.value[toy], 0))
const isPlaying = ref(false)
const result = ref('')
let playTimer: ReturnType<typeof setTimeout> | undefined

watch(counts, (value) => writeStorage('childhood', { counts: value }), { deep: true })

function clearPlayTimer(): void {
  if (playTimer !== undefined) clearTimeout(playTimer)
  playTimer = undefined
}
function selectToy(toy: ToyId): void {
  clearPlayTimer()
  selectedToy.value = toy
  isPlaying.value = false
  result.value = ''
}
function play(): void {
  if (isPlaying.value) return
  const toy = selectedToy.value
  clearPlayTimer()
  result.value = ''
  isPlaying.value = true
  counts.value = incrementPlayCount(counts.value, toy)
  if (!app.muted) soundPlayer.play(toy === 'fortune' ? 'page' : toy === 'top' ? 'rattle' : 'spin')
  vibrate(12, app.featureSettings.haptics)
  playTimer = setTimeout(() => {
    result.value = pickToyResult(toy)
    isPlaying.value = false
    playTimer = undefined
    if (!app.muted) soundPlayer.play('reveal')
    vibrate([12, 35, 18], app.featureSettings.haptics)
  }, toyPlayDurations[toy])
}
onBeforeUnmount(clearPlayTimer)
</script>

<template>
  <FeaturePage>
    <div class="childhood-intro">
      <div><span>BACK TO THE GOOD OLD DAYS</span><h2>把小时候，再玩一遍。</h2><p>没有电池，也没有攻略，快乐却很简单。</p></div>
      <span class="collection-badge">3 件老玩具</span>
    </div>

    <div class="toy-tabs" role="tablist" aria-label="童年玩具合集">
      <button
        v-for="toy in toyList" :id="`toy-tab-${toy.id}`" :key="toy.id" class="toy-tab"
        :class="{ active: selectedToy === toy.id }" type="button" role="tab"
        :aria-selected="selectedToy === toy.id" aria-controls="toy-panel"
        :data-testid="`select-${toy.id}`" @click="selectToy(toy.id)"
      >
        <span class="toy-tab-icon"><AppIcon :name="toy.icon" :size="25" /></span>
        <span><strong>{{ toy.name }}</strong><small :data-testid="`count-${toy.id}`">玩过 {{ counts[toy.id] }} 次</small></span>
      </button>
    </div>

    <section
      id="toy-panel" class="toy-stage" :class="[`toy-${selectedToy}`, { playing: isPlaying }]"
      role="tabpanel" :aria-labelledby="`toy-tab-${selectedToy}`"
    >
      <div class="stage-doodles" aria-hidden="true"><span>✦</span><i /><span>✧</span><i /></div>
      <div class="toy-visual" aria-hidden="true">
        <CopterToy v-if="selectedToy === 'copter'" :playing="isPlaying" :revealed="result !== ''" />
        <TopToy v-else-if="selectedToy === 'top'" :playing="isPlaying" :revealed="result !== ''" />
        <FortuneToy v-else :playing="isPlaying" :revealed="result !== ''" />
      </div>
      <div class="toy-copy">
        <span class="toy-subtitle">{{ selectedMeta.subtitle }}</span>
        <h3>{{ selectedMeta.name }}</h3>
        <p>{{ selectedMeta.description }}</p>
        <div class="play-result" aria-live="polite" data-testid="childhood-result">
          <AppIcon name="sparkles" :size="17" />
          <span>{{ isPlaying ? selectedMeta.playing : result || selectedMeta.prompt }}</span>
        </div>
        <button class="button toy-play" type="button" :disabled="isPlaying" data-testid="play-childhood" @click="play">
          <AppIcon :name="isPlaying ? 'pause' : 'play'" :size="18" />{{ isPlaying ? '正在玩…' : selectedMeta.action }}
        </button>
      </div>
    </section>

    <div class="memory-footer">
      <span><AppIcon name="heart" :size="16" />已经找回 <strong>{{ totalPlays }}</strong> 次小时候的快乐</span>
      <small>快乐不分年纪，想玩就再玩一次。</small>
    </div>
  </FeaturePage>
</template>

<style scoped>
.childhood-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }
.childhood-intro > div > span { color: var(--coral); font-size: 9px; font-weight: 850; letter-spacing: 2px; }
.childhood-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }.childhood-intro p { margin: 0; color: var(--muted); font-size: 12px; }
.collection-badge { padding: 8px 12px; color: var(--coral); background: var(--coral-soft); border: 1px dashed var(--coral); border-radius: 12px; font-size: 10px; transform: rotate(2deg); }
.toy-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }
.toy-tab { min-width: 0; padding: 13px 16px; display: flex; align-items: center; gap: 12px; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: 17px; text-align: left; cursor: pointer; transition: transform .18s, border-color .18s, background .18s; }
.toy-tab:hover { transform: translateY(-2px); }.toy-tab.active { background: var(--coral-soft); border-color: color-mix(in srgb, var(--coral) 45%, var(--line)); }
.toy-tab-icon { width: 44px; height: 44px; flex: 0 0 auto; display: grid; place-items: center; color: var(--coral); background: var(--coral-soft); border-radius: 13px; }.toy-tab.active .toy-tab-icon { color: #fff; background: var(--coral); }
.toy-tab strong, .toy-tab small { display: block; }.toy-tab strong { font-size: 13px; }.toy-tab small { margin-top: 4px; color: var(--muted); font-size: 9px; }
.toy-stage { --toy-accent: var(--mint-dark); --toy-soft: var(--mint-soft); position: relative; min-height: 405px; display: grid; grid-template-columns: 1.1fr .9fr; overflow: hidden; background: var(--toy-soft); border: 1px solid color-mix(in srgb, var(--toy-accent) 18%, var(--line)); border-radius: 26px; box-shadow: var(--shadow-stage); }
.toy-top { --toy-accent: var(--coral); --toy-soft: var(--coral-soft); }.toy-fortune { --toy-accent: var(--primary); --toy-soft: var(--primary-soft); }
.stage-doodles { position: absolute; inset: 0; pointer-events: none; }
.stage-doodles span { position: absolute; color: var(--toy-accent); font-size: 25px; opacity: .45; }.stage-doodles span:first-child { left: 7%; top: 12%; }.stage-doodles span:nth-of-type(2) { left: 43%; bottom: 12%; }
.stage-doodles i { position: absolute; width: 100px; height: 100px; border: 1px dashed color-mix(in srgb, var(--toy-accent) 22%, transparent); border-radius: 50%; }.stage-doodles i:nth-of-type(1) { left: -40px; bottom: -35px; }.stage-doodles i:nth-of-type(2) { left: 38%; top: -55px; }
.toy-visual { min-height: 350px; display: grid; place-items: center; perspective: 700px; }
.toy-copy { position: relative; z-index: 2; padding: 48px 42px 40px 15px; display: flex; flex-direction: column; justify-content: center; }
.toy-subtitle { color: var(--toy-accent); font-size: 9px; font-weight: 800; letter-spacing: 1.5px; }.toy-copy h3 { margin: 9px 0 12px; font-size: 34px; letter-spacing: -1px; }.toy-copy > p { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.9; }
.play-result { min-height: 60px; margin: 23px 0 16px; padding: 12px 14px; display: flex; align-items: center; gap: 8px; color: var(--toy-accent); background: color-mix(in srgb, var(--surface) 70%, transparent); border: 1px dashed color-mix(in srgb, var(--toy-accent) 35%, transparent); border-radius: 13px; font-size: 11px; line-height: 1.6; }.play-result .app-icon { flex: 0 0 auto; }
.toy-play { align-self: flex-start; color: #fff; background: var(--toy-accent); box-shadow: 0 5px 0 color-mix(in srgb, var(--toy-accent) 70%, #333); }

.memory-footer { margin-top: 16px; padding: 0 4px; display: flex; align-items: center; justify-content: space-between; gap: 15px; color: var(--muted); font-size: 11px; }.memory-footer > span { display: flex; align-items: center; gap: 5px; }.memory-footer .app-icon { color: var(--coral); }.memory-footer strong { color: var(--coral); font-size: 16px; }.memory-footer small { font-size: 9px; }

@media (max-width: 760px) { .toy-stage { grid-template-columns: 1fr; }.toy-visual { min-height: 265px; }.toy-copy { padding: 0 28px 30px; text-align: center; }.toy-copy > p { max-width: 420px; margin-inline: auto; }.toy-play { align-self: center; }.play-result { text-align: left; }.toy-tab { padding: 10px; gap: 8px; }.toy-tab-icon { width: 38px; height: 38px; } }
@media (max-width: 480px) { .childhood-intro h2 { font-size: 21px; }.collection-badge { display: none; }.toy-tabs { gap: 7px; }.toy-tab { padding: 9px 4px; flex-direction: column; gap: 5px; text-align: center; }.toy-tab strong { font-size: 11px; }.toy-tab small { font-size: 8px; }.toy-visual { min-height: 240px; transform: scale(.85); }.toy-copy { padding: 0 18px 24px; }.toy-copy h3 { font-size: 28px; }.memory-footer { justify-content: center; }.memory-footer small { display: none; } }
</style>