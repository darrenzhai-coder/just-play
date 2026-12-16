export interface AnswerRecord {
  id: string
  question: string
  answer: string
  createdAt: number
}

export interface AnswerBookData {
  history: AnswerRecord[]
}

export const answerPhrases = [
  '可以先从小处开始',
  '再等等，时机快到了',
  '换个角度，会有新发现',
  '这件事值得试一试',
  '先听听内心的声音',
  '别着急，答案正在路上',
  '可以，但别给自己太大压力',
  '先把今天过好',
  '去找朋友聊聊',
  '勇敢一点，会有惊喜',
  '现在不适合仓促决定',
  '你已经比想象中准备好了',
  '保持好奇，继续向前',
  '先放一放，明天再看',
  '试着相信这次直觉',
  '多做一步，就有转机',
  '不必追求完美',
  '好消息需要一点耐心',
  '选择让你轻松的那个方向',
  '答案就藏在行动里',
] as const

export function pickAnswer(random: () => number = Math.random): string {
  const index = Math.min(answerPhrases.length - 1, Math.floor(random() * answerPhrases.length))
  return answerPhrases[index] ?? answerPhrases[0]
}

export function appendAnswerHistory(
  history: AnswerRecord[], question: string, answer: string, now: number, id: string,
): AnswerRecord[] {
  return [{ id, question, answer, createdAt: now }, ...history].slice(0, 6)
}

export function isAnswerBookData(value: unknown): value is AnswerBookData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<AnswerBookData>
  return Array.isArray(data.history) && data.history.length <= 6 && data.history.every((item: unknown) => {
    if (typeof item !== 'object' || item === null) return false
    const record = item as Partial<AnswerRecord>
    return typeof record.id === 'string'
      && typeof record.question === 'string' && record.question.trim().length > 0 && record.question.length <= 80
      && typeof record.answer === 'string' && (answerPhrases as readonly string[]).includes(record.answer)
      && typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
  })
}