<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '../../components/AppIcon.vue'
import FeaturePage from '../../components/FeaturePage.vue'
import {
  createNote, deleteNote, isNoteArray, noteColors, serializeNotes, updateNote,
  type Note, type NoteColor,
} from '../../modules/notes'
import { readStorage } from '../../services/storage'
import { writeStorageWithFeedback as writeStorage } from '../../services/storageFeedback'

const notes = ref<Note[]>(readStorage<Note[]>('notes', [], isNoteArray))
const saveState = ref<'saved' | 'saving' | 'error'>('saved')
const deleted = ref<{ note: Note; index: number }>()
let saveTimer: ReturnType<typeof setTimeout> | undefined
let undoTimer: ReturnType<typeof setTimeout> | undefined
const colorNames: Record<NoteColor, string> = {
  yellow: '奶油黄', pink: '珊瑚粉', mint: '薄荷绿', violet: '雾紫色',
}

function saveNow(): void {
  if (saveTimer !== undefined) clearTimeout(saveTimer)
  saveTimer = undefined
  saveState.value = writeStorage('notes', serializeNotes(notes.value)) ? 'saved' : 'error'
}
function scheduleSave(): void {
  saveState.value = 'saving'
  if (saveTimer !== undefined) clearTimeout(saveTimer)
  saveTimer = setTimeout(saveNow, 450)
}
watch(notes, scheduleSave, { deep: true })
async function addNote(example = false): Promise<void> {
  const note = createNote(
    crypto.randomUUID(), Date.now(),
    noteColors[notes.value.length % noteColors.length] ?? 'yellow',
  )
  if (example) {
    note.title = '欢迎来到口袋便签'
    note.body = '点这里就能编辑。\n\n可以记下灵感、清单，或者今天的一点小确幸。\n所有内容都会自动保存在当前浏览器。'
  }
  notes.value.unshift(note)
  await nextTick()
  document.querySelector<HTMLInputElement>(`[data-note-title="${note.id}"]`)?.focus()
}
function editNote(id: string, patch: Partial<Pick<Note, 'title' | 'body' | 'color'>>): void {
  notes.value = updateNote(notes.value, id, patch, Date.now())
}
function removeNote(note: Note): void {
  const index = notes.value.findIndex((item) => item.id === note.id)
  notes.value = deleteNote(notes.value, note.id)
  deleted.value = { note, index }
  if (undoTimer !== undefined) clearTimeout(undoTimer)
  undoTimer = setTimeout(() => { deleted.value = undefined }, 6000)
}
function undoDelete(): void {
  if (!deleted.value) return
  const { note, index } = deleted.value
  notes.value.splice(Math.min(index, notes.value.length), 0, note)
  deleted.value = undefined
  if (undoTimer !== undefined) clearTimeout(undoTimer)
}
onBeforeUnmount(() => { saveNow(); if (undoTimer !== undefined) clearTimeout(undoTimer) })
</script>

<template>
  <FeaturePage>
    <div class="tool-intro"><div><span>LITTLE THOUGHTS</span><h2>一闪而过的，都值得留下。</h2><p>不用点保存，写下来就好。</p></div><button class="button new-note" type="button" data-testid="add-note" @click="addNote()"><AppIcon name="plus" :size="18" />新建便签</button></div>
    <div class="notes-toolbar"><span>{{ notes.length }} 张便签</span><span class="save-status" :class="saveState" role="status" data-testid="save-status"><i />{{ saveState === 'saving' ? '正在保存…' : saveState === 'error' ? '保存失败，请检查浏览器存储权限' : '所有更改已保存' }}</span></div>
    <div v-if="notes.length" class="notes-grid" data-testid="notes-grid">
      <article v-for="note in notes" :key="note.id" class="note-card" :class="`note-${note.color}`" :data-testid="`note-${note.id}`">
        <div class="note-top">
          <input :value="note.title" class="note-title" :data-note-title="note.id" maxlength="60" placeholder="无标题" :aria-label="`便签标题 ${note.id}`" @input="editNote(note.id, { title: ($event.target as HTMLInputElement).value })" />
          <button class="delete-note" type="button" :aria-label="`删除便签 ${note.title || '无标题'}`" title="删除，可撤销" @click="removeNote(note)"><AppIcon name="trash" :size="17" /></button>
        </div>
        <textarea :value="note.body" class="note-body" maxlength="5000" placeholder="写点什么吧…" :aria-label="`便签正文 ${note.id}`" @input="editNote(note.id, { body: ($event.target as HTMLTextAreaElement).value })" />
        <footer>
          <div class="note-colors" role="group" aria-label="便签颜色"><button v-for="color in noteColors" :key="color" type="button" :class="[`color-${color}`, { selected: note.color === color }]" :aria-label="colorNames[color]" :aria-pressed="note.color === color" @click="editNote(note.id, { color })"><span /></button></div>
          <time :datetime="new Date(note.updatedAt).toISOString()" data-testid="note-updated">最近更新 {{ new Date(note.updatedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }) }}</time>
        </footer>
      </article>
    </div>
    <div v-else class="notes-empty" data-testid="notes-empty"><span><AppIcon name="note" :size="38" /></span><h3>口袋还空着</h3><p>写一张便签，或者从示例开始。</p><div><button class="button" type="button" @click="addNote()"><AppIcon name="plus" :size="17" />新建便签</button><button class="button button-secondary" type="button" data-testid="example-note" @click="addNote(true)">看看示例</button></div></div>
    <div v-if="deleted" class="toast undo-toast" role="status" data-testid="undo-toast"><span>便签已删除</span><button type="button" @click="undoDelete">撤销</button><button type="button" aria-label="关闭撤销提示" @click="deleted = undefined"><AppIcon name="close" :size="16" /></button></div>
  </FeaturePage>
</template>

<style scoped>
.tool-intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 4px 0 20px; }.tool-intro > div > span { color: var(--mint-dark); font-size: 9px; font-weight: 850; letter-spacing: 2px; }.tool-intro h2 { margin: 6px 0; font-size: 25px; letter-spacing: -1px; }.tool-intro p { margin: 0; color: var(--muted); font-size: 12px; }.new-note { background: var(--mint-dark); }
.notes-toolbar { display: flex; justify-content: space-between; margin-bottom: 13px; color: var(--muted); font-size: 10px; }.save-status { display: flex; align-items: center; gap: 6px; }.save-status i { width: 6px; height: 6px; background: var(--mint); border-radius: 50%; }.save-status.saving i { background: var(--coral); }.save-status.error { color: var(--danger); }.save-status.error i { background: var(--danger); }
.notes-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; align-items: start; }.note-card { --note-bg: #fff5cf; --note-line: #e7dba9; min-width: 0; min-height: 250px; padding: 17px; display: flex; flex-direction: column; background: var(--note-bg); border: 1px solid var(--note-line); border-radius: 7px 20px 20px 20px; box-shadow: var(--shadow-sm); transition: transform .2s, box-shadow .2s; }.note-card:focus-within { transform: translateY(-3px) rotate(-.3deg); box-shadow: var(--shadow-md); }.note-pink { --note-bg: #ffeaE7; --note-line: #efcfca; }.note-mint { --note-bg: #e3f4e9; --note-line: #c6dfd0; }.note-violet { --note-bg: #eee9fb; --note-line: #d7cdec; }
:root[data-theme='dark'] .note-card { --note-bg: #403a2d; --note-line: #5b5138; }:root[data-theme='dark'] .note-pink { --note-bg: #443236; --note-line: #63454a; }:root[data-theme='dark'] .note-mint { --note-bg: #293e37; --note-line: #3d584c; }:root[data-theme='dark'] .note-violet { --note-bg: #373148; --note-line: #4d4363; }
.note-top { display: flex; align-items: center; gap: 5px; }.note-title { min-width: 0; flex: 1; padding: 4px; color: var(--text); background: transparent; border: 0; border-radius: 5px; font-size: 15px; font-weight: 800; outline-offset: 1px; }.note-title::placeholder { color: color-mix(in srgb, var(--text) 55%, transparent); }.delete-note { width: 30px; height: 30px; padding: 0; display: grid; place-items: center; color: var(--muted); background: transparent; border: 0; border-radius: 8px; cursor: pointer; opacity: .55; }.delete-note:hover { color: var(--danger); background: var(--surface); opacity: 1; }
.note-body { width: 100%; min-height: 145px; padding: 9px 4px; flex: 1; resize: vertical; color: var(--text); background: transparent; border: 0; border-radius: 5px; font-size: 12px; line-height: 1.9; outline-offset: 1px; }.note-body::placeholder { color: color-mix(in srgb, var(--text) 45%, transparent); }
.note-card footer { display: flex; align-items: center; justify-content: space-between; padding-top: 10px; border-top: 1px solid color-mix(in srgb, var(--note-line) 70%, transparent); }.note-card time { color: var(--muted); font-size: 9px; }.note-colors { display: flex; gap: 5px; }.note-colors button { width: 22px; height: 22px; padding: 0; display: grid; place-items: center; background: transparent; border: 0; border-radius: 50%; cursor: pointer; }.note-colors span { width: 13px; height: 13px; display: block; background: #f0d77b; border: 1px solid #0001; border-radius: 50%; }.note-colors .color-pink span { background: #efa69c; }.note-colors .color-mint span { background: #8fc9a6; }.note-colors .color-violet span { background: #b2a1df; }.note-colors button.selected { outline: 2px solid var(--text); outline-offset: 1px; }
.notes-empty { min-height: 365px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: color-mix(in srgb, var(--surface) 55%, transparent); border: 1px dashed var(--line-strong); border-radius: 24px; text-align: center; }.notes-empty > span { width: 75px; height: 75px; display: grid; place-items: center; color: var(--mint-dark); background: var(--mint-soft); border-radius: 24px 24px 24px 8px; transform: rotate(-5deg); }.notes-empty h3 { margin: 18px 0 7px; }.notes-empty p { margin: 0; color: var(--muted); font-size: 12px; }.notes-empty > div { display: flex; gap: 10px; margin-top: 22px; }.undo-toast button { padding: 5px 8px; color: var(--primary); background: var(--primary-soft); border: 0; border-radius: 7px; cursor: pointer; }.undo-toast button:last-child { padding: 5px; color: var(--muted); background: transparent; }
@media (max-width: 980px) { .notes-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 520px) { .tool-intro h2 { font-size: 20px; }.tool-intro p { display: none; }.new-note { min-height: 40px; padding: 0 12px; font-size: 11px; }.notes-grid { grid-template-columns: 1fr; }.note-card { min-height: 220px; }.notes-empty { min-height: 330px; } }
</style>