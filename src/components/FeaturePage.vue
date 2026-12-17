<script setup lang="ts">
import { computed, inject, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from './AppIcon.vue'
import AppModal from './AppModal.vue'
import { useFavoriteFeedback } from '../composables/favorite'
import { immersiveKey } from '../composables/immersive'
import { getFeatureByPath } from '../features/registry'
import { useAppStore } from '../stores/app'

const route = useRoute()
const router = useRouter()
const app = useAppStore()
const { burstingId, toggleFavorite } = useFavoriteFeedback()
const immersive = inject(immersiveKey)
const helpOpen = ref(false)
const feature = computed(() => getFeatureByPath(route.path))
onUnmounted(() => immersive?.setImmersive(false))
</script>

<template>
  <section v-if="feature" class="feature-page" :class="[`feature-${feature.category}`, `accent-${feature.accent}`]">
    <header class="feature-header">
      <button class="icon-button back-button" type="button" aria-label="返回首页" data-testid="back-home" @click="router.push('/')">
        <AppIcon name="back" />
      </button>
      <div class="feature-heading">
        <span class="feature-mini-icon"><AppIcon :name="feature.icon" :size="20" /></span>
        <div><h1>{{ feature.name }}</h1><p>{{ feature.category === 'game' ? 'PLAY MODE' : 'LITTLE TOOL' }}</p></div>
      </div>
      <div class="feature-actions">
        <button class="icon-button" :class="{ 'favorite-burst': burstingId === feature.id }" type="button" :aria-label="app.isFavorite(feature.id) ? '取消收藏' : '收藏'" :aria-pressed="app.isFavorite(feature.id)" data-testid="favorite-feature" @click="toggleFavorite(feature.id, feature.name)">
          <AppIcon name="heart" :class="{ filled: app.isFavorite(feature.id) }" />
        </button>
        <button class="icon-button" type="button" aria-label="查看帮助" @click="helpOpen = true"><AppIcon name="help" /></button>
        <button v-if="feature.category === 'game' && immersive" class="button button-secondary immerse-button" type="button" :aria-label="immersive.isImmersive.value ? '退出沉浸' : '沉浸模式'" :aria-pressed="immersive.isImmersive.value" @click="immersive.setImmersive(!immersive.isImmersive.value)">
          <AppIcon :name="immersive.isImmersive.value ? 'compress' : 'expand'" :size="18" />
          <span>{{ immersive.isImmersive.value ? '退出沉浸' : '沉浸模式' }}</span>
        </button>
      </div>
    </header>
    <div class="feature-content"><slot /></div>

    <AppModal :open="helpOpen" :title="`${feature.name} · 怎么玩`" @close="helpOpen = false">
      <ul class="help-list"><li v-for="item in feature.help" :key="item">{{ item }}</li></ul>
      <p class="help-privacy"><AppIcon name="check" :size="17" />无需登录，数据只留在你的浏览器中。</p>
    </AppModal>
  </section>
</template>

<style scoped>
.feature-page { --feature-accent: var(--primary); --feature-soft: var(--primary-soft); min-height: 100dvh; }
.accent-coral { --feature-accent: var(--coral); --feature-soft: var(--coral-soft); }
.accent-mint { --feature-accent: var(--mint-dark); --feature-soft: var(--mint-soft); }
.feature-header { width: min(1120px, 100%); min-height: 92px; margin: 0 auto; padding: 22px 38px; display: flex; align-items: center; gap: 16px; }
.feature-heading { display: flex; align-items: center; gap: 11px; }
.feature-mini-icon { width: 38px; height: 38px; display: grid; place-items: center; color: var(--feature-accent); background: var(--feature-soft); border-radius: 12px; }
.feature-heading h1 { margin: 0; font-size: 18px; letter-spacing: -.4px; }
.feature-heading p { margin: 2px 0 0; color: var(--muted); font-size: 8px; font-weight: 800; letter-spacing: 1.7px; }
.feature-actions { display: flex; align-items: center; gap: 7px; margin-left: auto; }
.filled { fill: var(--coral); color: var(--coral); }
.back-button { margin-right: 4px; }
.immerse-button { margin-left: 4px; }
.feature-content { width: min(1120px, 100%); margin: 0 auto; padding: 10px 38px 48px; }
.help-list { margin: 0; padding-left: 20px; color: var(--text); }
.help-list li { margin: 10px 0; font-size: 14px; line-height: 1.8; }
.help-privacy { display: flex; align-items: center; gap: 8px; margin: 24px 0 0; padding: 12px; color: var(--mint-dark); background: var(--mint-soft); border-radius: 12px; font-size: 12px; }
@media (max-width: 600px) {
  .feature-header { min-height: 76px; padding: 14px 16px; gap: 9px; }
  .feature-mini-icon { display: none; }
  .feature-heading h1 { font-size: 16px; }
  .feature-actions { gap: 2px; }
  .immerse-button { width: 40px; height: 40px; padding: 0; }
  .immerse-button span { display: none; }
  .feature-content { padding: 8px 16px 30px; }
}
</style>