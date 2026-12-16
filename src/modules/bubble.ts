export function createBubbleSheet(total = 96): boolean[] {
  if (!Number.isInteger(total) || total <= 0) throw new RangeError('泡泡数量必须为正整数')
  return Array.from({ length: total }, () => false)
}

export function pressBubble(bubbles: boolean[], index: number): boolean {
  if (!Number.isInteger(index) || index < 0 || index >= bubbles.length || bubbles[index]) return false
  bubbles[index] = true
  return true
}

export function countPopped(bubbles: boolean[]): number {
  return bubbles.filter(Boolean).length
}