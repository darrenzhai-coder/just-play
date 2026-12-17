import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StorageWarning from '../../src/components/StorageWarning.vue'
import { dismissStorageErrors, writeStorageWithFeedback } from '../../src/services/storageFeedback'

const featureKeys = [
  'app', 'muyu-total', 'clicker-high-score', 'childhood',
  'pomodoro', 'notes', 'random', 'answer-book', 'navigation',
]

describe('各功能存储失败可见反馈', () => {
  beforeEach(() => {
    dismissStorageErrors()
    window.localStorage.clear()
  })

  it.each(featureKeys)('%s 写入失败时显示全局提示', async (name) => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied') })
    expect(writeStorageWithFeedback(name, { test: true })).toBe(false)
    const wrapper = mount(StorageWarning)
    expect(wrapper.get('[role="alert"]').text()).toContain('部分更改未能保存')
    await wrapper.get('button').trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('对应功能再次写入成功后清除错误状态', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    setItem.mockImplementationOnce(() => { throw new Error('full') })
    expect(writeStorageWithFeedback('notes', [])).toBe(false)
    expect(mount(StorageWarning).find('[role="alert"]').exists()).toBe(true)
    expect(writeStorageWithFeedback('notes', [])).toBe(true)
    expect(mount(StorageWarning).find('[role="alert"]').exists()).toBe(false)
  })
})