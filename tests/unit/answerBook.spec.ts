import { describe, expect, it } from 'vitest'
import {
  answerPhrases, appendAnswerHistory, isAnswerBookData, pickAnswer, type AnswerRecord,
} from '../../src/modules/answerBook'

describe('答案之书核心逻辑', () => {
  it('按随机数边界从答案库抽取答案', () => {
    expect(pickAnswer(() => 0)).toBe(answerPhrases[0])
    expect(pickAnswer(() => 0.5)).toBe(answerPhrases[Math.floor(answerPhrases.length / 2)])
    expect(pickAnswer(() => 0.999999)).toBe(answerPhrases.at(-1))
  })

  it('新记录置顶且最多保留六条，不修改原历史', () => {
    const original: AnswerRecord[] = Array.from({ length: 6 }, (_, index) => ({
      id: `id-${index}`, question: `问题${index}`, answer: answerPhrases[0], createdAt: index,
    }))
    const result = appendAnswerHistory(original, '  新问题  ', answerPhrases[1], 1000, 'new-id')
    expect(result).toHaveLength(6)
    expect(result[0]).toEqual({ id: 'new-id', question: '  新问题  ', answer: answerPhrases[1], createdAt: 1000 })
    expect(result.at(-1)?.id).toBe('id-4')
    expect(original).toHaveLength(6)
    expect(original[0]?.id).toBe('id-0')
  })

  it('接受结构完整且答案有效的本地记录', () => {
    expect(isAnswerBookData({
      history: [{ id: 'one', question: '今天出门吗？', answer: answerPhrases[0], createdAt: 1000 }],
    })).toBe(true)
    expect(isAnswerBookData({ history: [] })).toBe(true)
  })

  it('拒绝空白问题、未知答案和非法时间', () => {
    const valid = { id: 'one', question: '问题', answer: answerPhrases[0], createdAt: 1000 }
    expect(isAnswerBookData({ history: [{ ...valid, question: '   ' }] })).toBe(false)
    expect(isAnswerBookData({ history: [{ ...valid, answer: '未收录答案' }] })).toBe(false)
    expect(isAnswerBookData({ history: [{ ...valid, createdAt: Number.NaN }] })).toBe(false)
    expect(isAnswerBookData({ history: [{ ...valid, question: '问'.repeat(81) }] })).toBe(false)
  })

  it('拒绝超过六条或结构损坏的历史数据', () => {
    const records = Array.from({ length: 7 }, (_, index) => ({
      id: `${index}`, question: `问题${index}`, answer: answerPhrases[0], createdAt: index,
    }))
    expect(isAnswerBookData({ history: records })).toBe(false)
    expect(isAnswerBookData({ history: 'broken' })).toBe(false)
    expect(isAnswerBookData(null)).toBe(false)
  })
})