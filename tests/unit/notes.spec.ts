import { describe, expect, it } from 'vitest'
import { createNote, deleteNote, isNoteArray, serializeNotes, updateNote } from '../../src/modules/notes'

describe('便签数据与持久化转换', () => {
  it('新增便签包含稳定 ID 与时间戳', () => {
    expect(createNote('note-1', 1000, 'mint')).toEqual({
      id: 'note-1', title: '', body: '', color: 'mint', createdAt: 1000, updatedAt: 1000,
    })
  })

  it('编辑仅更新目标便签且不修改原数组', () => {
    const original = [createNote('one', 1000), createNote('two', 1001)]
    const updated = updateNote(original, 'one', { title: '购物', body: '牛奶\n鸡蛋', color: 'pink' }, 2000)
    expect(updated[0]).toMatchObject({ title: '购物', body: '牛奶\n鸡蛋', color: 'pink', updatedAt: 2000 })
    expect(updated[1]).toEqual(original[1])
    expect(original[0]?.title).toBe('')
    expect(updated).not.toBe(original)
  })

  it('删除仅移除目标便签', () => {
    const notes = [createNote('one', 1000), createNote('two', 1001)]
    expect(deleteNote(notes, 'one').map((note) => note.id)).toEqual(['two'])
    expect(notes).toHaveLength(2)
  })

  it('序列化生成可安全写入的独立数据副本', () => {
    const notes = [createNote('one', 1000, 'violet')]
    const serialized = serializeNotes(notes)
    expect(serialized).toEqual(notes)
    expect(serialized).not.toBe(notes)
    expect(serialized[0]).not.toBe(notes[0])
    expect(isNoteArray(JSON.parse(JSON.stringify(serialized)))).toBe(true)
  })

  it.each([
    ['非法颜色', { color: 'blue' }],
    ['非法正文', { body: 42 }],
    ['缺少时间', { createdAt: undefined }],
  ])('拒绝%s的持久化记录', (_name, patch) => {
    const note = { ...createNote('one', 1000), ...patch }
    expect(isNoteArray([note])).toBe(false)
    expect(isNoteArray({ note })).toBe(false)
  })
})