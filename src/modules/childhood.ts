export const toyIds = ['copter', 'top', 'fortune'] as const
export type ToyId = typeof toyIds[number]
export type PlayCounts = Record<ToyId, number>

export interface ChildhoodData {
  counts: PlayCounts
}

export const toyResults: Record<ToyId, readonly string[]> = {
  copter: ['飞过了楼下的梧桐树', '一路飞向放学后的晚霞', '挂在了回忆里的电线旁'],
  top: ['转出了小卖部门口的快乐', '这一圈，转回了那个夏天', '稳稳转住了整个童年'],
  fortune: ['今天宜再吃一根冰棍', '放学路上，慢慢走', '和好朋友再玩一局', '今晚的风，有橘子汽水的味道'],
}

/** 各玩具一次游玩的动画总时长（ms），需与各玩具组件 CSS 动画时长一致。 */
export const toyPlayDurations: Record<ToyId, number> = {
  copter: 2400,
  top: 3000,
  fortune: 2200,
}

export function emptyPlayCounts(): PlayCounts {
  return { copter: 0, top: 0, fortune: 0 }
}

export function incrementPlayCount(counts: PlayCounts, toy: ToyId): PlayCounts {
  return { ...counts, [toy]: Math.min(999999, counts[toy] + 1) }
}

export function pickToyResult(toy: ToyId, random: () => number = Math.random): string {
  const results = toyResults[toy]
  const index = Math.min(results.length - 1, Math.floor(random() * results.length))
  return results[index] ?? results[0] ?? ''
}

export function isChildhoodData(value: unknown): value is ChildhoodData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<ChildhoodData>
  if (typeof data.counts !== 'object' || data.counts === null) return false
  const counts = data.counts as Partial<PlayCounts>
  return toyIds.every((toy) => {
    const count = counts[toy]
    return typeof count === 'number' && Number.isInteger(count) && count >= 0 && count <= 999999
  })
}