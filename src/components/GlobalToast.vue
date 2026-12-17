<script setup lang="ts">
import { toastMessage } from '../services/toast'
import AppIcon from './AppIcon.vue'
</script>

<template>
  <div class="toast-anchor">
    <Transition name="toast">
      <div v-if="toastMessage" class="toast-content" role="status" data-testid="global-toast">
        <AppIcon name="check" :size="17" />{{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.toast-anchor { position: fixed; z-index: 75; left: calc(50% + var(--sidebar-width) / 2); bottom: 26px; transform: translateX(-50%); pointer-events: none; }
.toast-content { width: max-content; max-width: min(420px, calc(100vw - 32px)); padding: 12px 17px; display: flex; align-items: center; gap: 8px; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-md); font-size: 13px; }
.toast-content .app-icon { color: var(--mint-dark); }
.toast-enter-active, .toast-leave-active { transition: opacity var(--motion-fast) ease, transform var(--motion-fast) var(--motion-ease); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(var(--motion-distance)); }
@media (max-width: 760px) { .toast-anchor { left: 50%; bottom: 94px; } }
</style>