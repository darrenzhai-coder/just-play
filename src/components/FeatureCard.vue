<script setup lang="ts">
import { useFavoriteFeedback } from '../composables/favorite'
import type { FeatureMeta } from '../features/registry'
import { useAppStore } from '../stores/app'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{ feature: FeatureMeta; compact?: boolean; visitedAt?: number }>(), { compact: false, visitedAt: 0 })
const app = useAppStore()
const { burstingId, toggleFavorite } = useFavoriteFeedback()
function formatTime(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60000)
  if (minutes < 1) return '刚刚玩过'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`
  return '之前玩过'
}
</script>

<template>
  <article class="feature-card" :class="[`accent-${feature.accent}`, `motif-${feature.id}`, { compact }]" :data-testid="`feature-card-${feature.id}`">
    <RouterLink class="card-link" :to="feature.path" :data-testid="`open-${feature.id}`">
      <div class="card-top">
        <span class="card-icon"><AppIcon :name="feature.icon" :size="compact ? 23 : 29" /></span>
        <span v-if="!compact" class="card-category">{{ feature.category === 'game' ? '小游戏' : '小工具' }}</span>
      </div>
      <div class="card-copy">
        <h3>{{ feature.name }}</h3>
        <p v-if="!compact">{{ feature.description }}</p>
        <small v-else-if="visitedAt">{{ formatTime(visitedAt) }}</small>
        <small v-else>{{ feature.category === 'game' ? '解压小游戏' : '常用工具' }}</small>
      </div>
      <span v-if="!compact" class="card-arrow"><AppIcon name="arrow" :size="19" /></span>
    </RouterLink>
    <button class="card-favorite" :class="{ 'favorite-burst': burstingId === feature.id }" type="button" :aria-label="`${app.isFavorite(feature.id) ? '取消收藏' : '收藏'}${feature.name}`" :aria-pressed="app.isFavorite(feature.id)" @click="toggleFavorite(feature.id, feature.name)">
      <AppIcon name="heart" :size="18" :class="{ filled: app.isFavorite(feature.id) }" />
    </button>
  </article>
</template>

<style scoped>
.feature-card { --card-accent: var(--primary); --card-soft: var(--primary-soft); position: relative; min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 21px; box-shadow: var(--shadow-sm); transition: transform .2s cubic-bezier(.2,.8,.2,1), box-shadow .2s, border-color .2s; overflow: hidden; }
.feature-card::after { content: ''; position: absolute; inset: auto -20px -45px auto; width: 100px; height: 100px; background: var(--card-soft); border-radius: 50%; opacity: .65; pointer-events: none; }
.feature-card::before { content: ''; position: absolute; right: 0; bottom: 0; width: 118px; height: 112px; opacity: .13; pointer-events: none; }
.feature-card:hover { transform: translateY(-4px) rotate(-.3deg); border-color: color-mix(in srgb, var(--card-accent) 30%, var(--line)); box-shadow: var(--shadow-md); }
.accent-coral { --card-accent: var(--coral); --card-soft: var(--coral-soft); }.accent-mint { --card-accent: var(--mint-dark); --card-soft: var(--mint-soft); }
.motif-bubble::before { background: radial-gradient(circle, var(--primary-vivid) 2px, transparent 2.5px); background-size: 16px 16px; }
.motif-muyu::before { background: repeating-radial-gradient(circle at right bottom, transparent 0 13px, var(--coral-vivid) 14px 15px, transparent 16px 26px); }
.motif-clicker::before { background: radial-gradient(circle at right bottom, transparent 0 18px, var(--mint-vivid) 19px 21px, transparent 22px 33px, var(--mint-vivid) 34px 36px, transparent 37px); }
.motif-childhood::before { background: repeating-linear-gradient(125deg, transparent 0 12px, var(--coral-vivid) 13px 15px, transparent 16px 25px); }
.motif-pomodoro::before { background: repeating-conic-gradient(from 0deg at right bottom, var(--coral-vivid) 0deg 3deg, transparent 3deg 30deg); mask-image: radial-gradient(circle, transparent 45%, #000 46%); }
.motif-notes::before { background-image: linear-gradient(var(--mint-vivid) 1px, transparent 1px), linear-gradient(90deg, var(--mint-vivid) 1px, transparent 1px); background-size: 14px 14px; }
.motif-random::before { background: repeating-radial-gradient(ellipse at right bottom, transparent 0 14px, var(--primary-vivid) 15px 16px, transparent 17px 28px); transform: rotate(-18deg); }
.motif-answers::before { background: repeating-linear-gradient(0deg, transparent 0 13px, var(--primary-vivid) 14px 15px, transparent 16px 22px); }
.card-link { position: relative; z-index: 1; min-height: 205px; padding: 21px; display: flex; flex-direction: column; color: var(--text); text-decoration: none; }.card-top { display: flex; align-items: flex-start; justify-content: space-between; padding-right: 30px; }.card-icon { width: 53px; height: 53px; display: grid; place-items: center; color: var(--card-accent); background: var(--card-soft); border-radius: 17px 17px 17px 6px; transition: transform .25s; }.feature-card:hover .card-icon { transform: rotate(-6deg) scale(1.05); }.card-category { margin-top: 3px; color: var(--muted); font-size: 10px; font-weight: 600; letter-spacing: 1px; }
.card-copy { margin-top: auto; padding-top: 19px; }.card-copy h3 { margin: 0 0 7px; font-size: 17px; }.card-copy p { min-height: 36px; margin: 0; color: var(--muted); font-size: 14px; line-height: 1.6; }.card-copy small { color: var(--muted); font-size: 12px; }.card-arrow { position: absolute; right: 20px; bottom: 22px; color: var(--card-accent); opacity: 0; transform: translateX(-6px); transition: .2s; }.feature-card:hover .card-arrow { opacity: 1; transform: none; }
.card-favorite { position: absolute; z-index: 2; top: 14px; right: 14px; width: 36px; height: 36px; display: grid; place-items: center; color: var(--muted); background: transparent; border: 0; border-radius: 50%; cursor: pointer; opacity: .65; }.card-favorite:hover { color: var(--coral); background: var(--coral-soft); opacity: 1; }.filled { fill: var(--coral); color: var(--coral); opacity: 1; }
.compact { box-shadow: none; }.compact::after { width: 75px; height: 75px; }.compact::before { width: 75px; height: 75px; }.compact .card-link { min-height: 118px; padding: 15px; flex-direction: row; align-items: center; gap: 13px; }.compact .card-top { padding: 0; }.compact .card-icon { width: 43px; height: 43px; border-radius: 13px 13px 13px 5px; }.compact .card-copy { margin: 0; padding: 0; }.compact .card-copy h3 { margin-bottom: 4px; font-size: 14px; }.compact .card-favorite { top: 8px; right: 8px; width: 32px; height: 32px; }
@media (max-width: 600px) { .card-link { min-height: 178px; padding: 17px; }.card-icon { width: 46px; height: 46px; }.card-category { display: none; }.card-copy p { font-size: 14px; }.card-arrow { display: none; }.compact .card-link { min-height: 96px; } }
</style>