<script setup lang="ts">
withDefaults(defineProps<{ active?: boolean; count?: number }>(), { active: true, count: 16 })
const colors = ['#6c5ce7', '#ef765f', '#68c9ad']
</script>

<template>
  <div v-if="active" class="celebration-confetti" aria-hidden="true">
    <span
      v-for="index in count" :key="index" class="confetti-piece"
      :style="{
        left: `${8 + (index * 37) % 86}%`,
        backgroundColor: colors[index % colors.length],
        animationDelay: `${(index % 6) * 45}ms`,
      }"
    />
  </div>
</template>

<style scoped>
.celebration-confetti { position: absolute; z-index: 1; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
.confetti-piece { position: absolute; top: -12px; width: 8px; height: 13px; border-radius: 3px; animation: confetti-fall 1.6s ease-out both; }
@keyframes confetti-fall {
  0% { opacity: 0; transform: translateY(0) rotate(0); }
  12% { opacity: 1; }
  100% { opacity: 0; transform: translateY(480px) rotate(420deg); }
}
</style>