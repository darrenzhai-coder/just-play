<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const visible = ref(false)
const closing = ref(false)
let closeTimer: ReturnType<typeof setTimeout> | undefined

function finishClose(): void {
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = undefined
  visible.value = false
  if (dialog.value?.open) dialog.value.close()
}
function requestClose(): void {
  closing.value = true
  visible.value = false
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) { finishClose(); return }
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = setTimeout(finishClose, 120)
}
function onNativeClose(): void {
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = undefined
  visible.value = false
  closing.value = false
  emit('close')
}

watch(() => props.open, async (open) => {
  await nextTick()
  if (open) {
    if (closeTimer !== undefined) clearTimeout(closeTimer)
    closeTimer = undefined
    closing.value = false
    if (!dialog.value?.open) dialog.value?.showModal()
    visible.value = true
  } else if (dialog.value?.open) {
    requestClose()
  } else {
    visible.value = false
  }
}, { immediate: true })
onBeforeUnmount(() => { if (closeTimer !== undefined) clearTimeout(closeTimer) })
</script>

<template>
  <dialog
    ref="dialog" class="app-modal" :class="{ closing }" :aria-label="title"
    @close="onNativeClose" @cancel.prevent="requestClose"
    @click="dialog && $event.target === dialog && requestClose()"
  >
    <Transition name="modal">
      <div v-if="visible" class="modal-card">
        <header class="modal-header">
          <h2>{{ title }}</h2>
          <button class="icon-button" type="button" aria-label="关闭弹窗" @click="requestClose">
            <AppIcon name="close" />
          </button>
        </header>
        <div class="modal-body"><slot /></div>
      </div>
    </Transition>
  </dialog>
</template>

<style scoped>
.app-modal::backdrop { opacity: 1; animation: backdrop-in var(--motion-fast) ease; transition: opacity var(--motion-fast) ease; }
.app-modal.closing::backdrop { opacity: 0; }
.modal-enter-active { transition: opacity var(--motion-base) ease, transform var(--motion-base) var(--motion-ease); }
.modal-leave-active { transition: opacity var(--motion-exit) ease, transform var(--motion-exit) var(--motion-ease); }
.modal-enter-from, .modal-leave-to { opacity: 0; transform: translateY(var(--motion-distance)) scale(.96); }
@keyframes backdrop-in { from { opacity: 0; } }
</style>