import { describe, expect, it } from 'vitest'
import {
  emptyPlayCounts, incrementPlayCount, isChildhoodData, pickToyResult, toyIds, toyPlayDurations, toyResults,
} from '../../src/modules/childhood'

describe('童年记忆玩具核心逻辑', () => {
  it('初始计数相互独立且从零开始', () => {
    const first = emptyPlayCounts()
    const second = emptyPlayCounts()
    expect(first).toEqual({ copter: 0, top: 0, fortune: 0 })
    expect(first).not.toBe(second)
    expect(toyIds).toEqual(['copter', 'top', 'fortune'])
  })

  it('只增加当前玩具次数且不修改原数据', () => {
    const original = { copter: 2, top: 3, fortune: 4 }
    const result = incrementPlayCount(original, 'top')
    expect(result).toEqual({ copter: 2, top: 4, fortune: 4 })
    expect(original.top).toBe(3)
  })

  it('游玩次数达到上限后不再溢出', () => {
    const result = incrementPlayCount({ copter: 999999, top: 0, fortune: 0 }, 'copter')
    expect(result.copter).toBe(999999)
  })

  it('每种玩具都按随机数边界返回自己的结果', () => {
    for (const toy of toyIds) {
      expect(pickToyResult(toy, () => 0)).toBe(toyResults[toy][0])
      expect(pickToyResult(toy, () => 0.999999)).toBe(toyResults[toy].at(-1))
    }
  })

  it('每种玩具都有与 CSS 动画对齐的正整数播放时长', () => {
    expect(Object.keys(toyPlayDurations).sort()).toEqual([...toyIds].sort())
    for (const toy of toyIds) {
      expect(Number.isInteger(toyPlayDurations[toy])).toBe(true)
      expect(toyPlayDurations[toy]).toBeGreaterThanOrEqual(1500)
    }
  })

  it('接受完整计数并拒绝损坏、越界或非整数数据', () => {
    expect(isChildhoodData({ counts: { copter: 0, top: 10, fortune: 999999 } })).toBe(true)
    expect(isChildhoodData({ counts: { copter: 0, top: 10 } })).toBe(false)
    expect(isChildhoodData({ counts: { copter: -1, top: 0, fortune: 0 } })).toBe(false)
    expect(isChildhoodData({ counts: { copter: 1.5, top: 0, fortune: 0 } })).toBe(false)
    expect(isChildhoodData({ counts: { copter: 1000000, top: 0, fortune: 0 } })).toBe(false)
    expect(isChildhoodData(null)).toBe(false)
  })
})