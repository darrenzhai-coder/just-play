import { describe, expect, it } from 'vitest'
import { countPopped, createBubbleSheet, pressBubble } from '../../src/modules/bubble'

describe('泡泡纸计数', () => {
  it('创建指定数量的未挤破泡泡', () => {
    expect(createBubbleSheet(96)).toHaveLength(96)
    expect(countPopped(createBubbleSheet(96))).toBe(0)
  })

  it('重复点击同一泡泡不重复计数', () => {
    const bubbles = createBubbleSheet(4)
    expect(pressBubble(bubbles, 1)).toBe(true)
    expect(pressBubble(bubbles, 1)).toBe(false)
    expect(countPopped(bubbles)).toBe(1)
  })

  it.each([-1, 4, 1.5, Number.NaN])('拒绝非法索引 %s', (index) => {
    const bubbles = createBubbleSheet(4)
    expect(pressBubble(bubbles, index)).toBe(false)
    expect(countPopped(bubbles)).toBe(0)
  })

  it('全部挤破后正确计数', () => {
    const bubbles = createBubbleSheet(3)
    bubbles.forEach((_, index) => pressBubble(bubbles, index))
    expect(countPopped(bubbles)).toBe(3)
  })
})