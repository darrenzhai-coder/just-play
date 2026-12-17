<script setup lang="ts">
import { dismissStorageErrors, hasStorageError } from '../services/storageFeedback'
import AppIcon from './AppIcon.vue'
</script>

<template>
  <div v-if="hasStorageError" class="storage-warning" role="alert" data-testid="storage-error">
    <AppIcon name="help" :size="19" />
    <span>部分更改未能保存，请检查浏览器存储空间或权限。</span>
    <button type="button" aria-label="关闭存储错误提示" @click="dismissStorageErrors">知道了</button>
  </div>
</template>

<style scoped>
.storage-warning { position: fixed; z-index: 80; left: calc(50% + var(--sidebar-width) / 2); bottom: 24px; width: max-content; max-width: calc(100vw - var(--sidebar-width) - 40px); padding: 12px 14px; display: flex; align-items: center; gap: 10px; color: var(--danger); background: var(--surface); border: 1px solid color-mix(in srgb, var(--danger) 35%, var(--line)); border-radius: 14px; box-shadow: var(--shadow-md); transform: translateX(-50%); font-size: 13px; }
.storage-warning span { line-height: 1.6; }
.storage-warning button { flex: 0 0 auto; padding: 6px 9px; color: var(--danger); background: var(--coral-soft); border: 0; border-radius: 8px; cursor: pointer; }
@media (max-width: 760px) {
  .storage-warning { left: 16px; right: 16px; bottom: 94px; width: auto; max-width: none; transform: none; font-size: 12px; }
}
</style>