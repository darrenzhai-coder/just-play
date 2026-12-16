import { describe, expect, it } from 'vitest'
import { appendHistory, drawOption, isRandomData, validateOptions, type DrawRecord } from '../../src/modules/randomDecision'

describe('随机决定核心逻辑', () => {
  it('拒绝空白、空数组和单选项', () => {
    expect(validateOptions([])).toBe('至少需要两个非空选项')
    expect(validateOptions(['唯一'])).toBe('至少需要两个非空选项')
    expect(validateOptions(['有效', '   '])).toBe('选项不能为空或只包含空格')
    expect(validateOptions(['有效', ''])).toBe('选项不能为空或只包含空格')
  })

  it('拒绝首尾空格或大小写不同造成的重复选项', () => {
    expect(validateOptions(['火锅', ' 火锅 '])).toBe('存在重复选项，请修改后再抽取')
    expect(validateOptions(['A', 'a'])).toBe('存在重复选项，请修改后再抽取')
    expect(validateOptions(['火锅', '寿司'])).toBeNull()
  })

  it('按随机数抽取并去除选项首尾空格', () => {
    const options = [' 火锅 ', '寿司', '沙拉']
    expect(drawOption(options, () => 0)).toBe('火锅')
    expect(drawOption(options, () => .5)).toBe('寿司')
    expect(drawOption(options, () => .999999)).toBe('沙拉')
    expect(drawOption(['', '沙拉'], () => 0)).toBeNull()
  })

  it('历史新记录在前且最多保留 20 条', () => {
    let history: DrawRecord[] = []
    for (let index = 0; index < 25; index += 1) {
      history = appendHistory(history, `结果${index}`, 1000 + index, `id-${index}`)
    }
    expect(history).toHaveLength(20)
    expect(history[0]).toEqual({ id: 'id-24', result: '结果24', createdAt: 1024 })
    expect(history.at(-1)?.result).toBe('结果5')
  })

  it('安全校验本地持久化结构', () => {
    expect(isRandomData({ options: ['一', '二'], history: [] })).toBe(true)
    expect(isRandomData({ options: ['一', 2], history: [] })).toBe(false)
    expect(isRandomData({ options: ['一', '二'], history: [{ id: 1, result: '一', createdAt: 0 }] })).toBe(false)
  })
})