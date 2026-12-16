export interface DrawRecord {
  id: string
  result: string
  createdAt: number
}
export interface RandomData {
  options: string[]
  history: DrawRecord[]
}

export function validateOptions(options: string[]): string | null {
  const trimmed = options.map((option) => option.trim())
  if (trimmed.some((option) => option.length === 0)) return '选项不能为空或只包含空格'
  if (trimmed.length < 2) return '至少需要两个非空选项'
  if (new Set(trimmed.map((option) => option.toLocaleLowerCase())).size !== trimmed.length) return '存在重复选项，请修改后再抽取'
  return null
}

export function drawOption(options: string[], random: () => number = Math.random): string | null {
  if (validateOptions(options) !== null) return null
  const trimmed = options.map((option) => option.trim())
  const index = Math.min(trimmed.length - 1, Math.floor(random() * trimmed.length))
  return trimmed[index] ?? null
}

export function appendHistory(history: DrawRecord[], result: string, now: number, id: string): DrawRecord[] {
  return [{ id, result, createdAt: now }, ...history].slice(0, 20)
}

export function isRandomData(value: unknown): value is RandomData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<RandomData>
  return Array.isArray(data.options) && data.options.length <= 30
    && data.options.every((option) => typeof option === 'string' && option.length <= 100)
    && Array.isArray(data.history) && data.history.every((item: unknown) => {
      if (typeof item !== 'object' || item === null) return false
      const record = item as Partial<DrawRecord>
      return typeof record.id === 'string' && typeof record.result === 'string'
        && typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
    })
}