<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()

watch(() => props.open, async (open) => {
  await nextTick()
  if (open && !dialog.value?.open) dialog.value?.showModal()
  if (!open && dialog.value?.open) dialog.value.close()
}, { immediate: true })
</script>

<template>
  <dialog
    ref="dialog"
    class="app-modal"
    :aria-label="title"
    @close="emit('close')"
    @click="dialog && $event.target === dialog && dialog.close()"
  >
    <div class="modal-card">
      <header class="modal-header">
        <h2>{{ title }}</h2>
        <button class="icon-button" type="button" aria-label="关闭弹窗" @click="dialog?.close()">
          <AppIcon name="close" />
        </button>
      </header>
      <div class="modal-body"><slot /></div>
    </div>
  </dialog>
</template>