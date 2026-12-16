import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearStorage, readStorage, storageKey, writeStorage } from '../../src/services/storage'

interface TestData { count: number; label: string }
const fallback: TestData = { count: 0, label: '默认' }
const isTestData = (value: unknown): value is TestData => {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<TestData>
  return typeof data.count === 'number' && typeof data.label === 'string'
}

describe('版本化本地存储', () => {
  beforeEach(() => { window.localStorage.clear() })

  it('正常写入并读取统一前缀与版本号', () => {
    expect(writeStorage('test', { count: 3, label: '正常' })).toBe(true)
    expect(readStorage('test', fallback, isTestData)).toEqual({ count: 3, label: '正常' })
    expect(JSON.parse(window.localStorage.getItem(storageKey('test')) ?? '{}')).toMatchObject({ version: 1 })
    expect(storageKey('test')).toBe('just-play:test')
  })

  it('异常 JSON 安全恢复默认值', () => {
    window.localStorage.setItem(storageKey('test'), '{broken json')
    expect(readStorage('test', fallback, isTestData)).toEqual(fallback)
  })

  it.each([
    ['版本过期', JSON.stringify({ version: 0, data: { count: 9, label: '旧版' } })],
    ['字段非法', JSON.stringify({ version: 1, data: { count: '9', label: null } })],
    ['缺少信封', JSON.stringify({ count: 9, label: '无版本' })],
    ['值为空', 'null'],
  ])('%s 时安全回退', (_name, raw) => {
    window.localStorage.setItem(storageKey('test'), raw)
    expect(readStorage('test', fallback, isTestData)).toEqual(fallback)
  })

  it('浏览器拒绝访问存储时不抛出异常', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied') })
    expect(readStorage('test', fallback, isTestData)).toEqual(fallback)
  })

  it('只清除本应用的数据', () => {
    writeStorage('one', { count: 1, label: '一' })
    writeStorage('two', { count: 2, label: '二' })
    window.localStorage.setItem('other-app', 'keep')
    clearStorage()
    expect(window.localStorage.getItem('other-app')).toBe('keep')
    expect(window.localStorage.getItem(storageKey('one'))).toBeNull()
    expect(window.localStorage.getItem(storageKey('two'))).toBeNull()
  })
})