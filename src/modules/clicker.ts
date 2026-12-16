export type ClickerStatus = 'idle' | 'running' | 'finished'
export interface ClickerSnapshot {
  status: ClickerStatus
  score: number
  combo: number
  maxCombo: number
  remainingMs: number
}

export class ClickerGame {
  readonly durationMs: number
  private status: ClickerStatus = 'idle'
  private score = 0
  private combo = 0
  private maxCombo = 0
  private endAt = 0
  private remainingMs: number

  constructor(durationSeconds = 30) {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) throw new RangeError('时长必须大于 0')
    this.durationMs = durationSeconds * 1000
    this.remainingMs = this.durationMs
  }

  start(now: number): boolean {
    if (this.status === 'running') return false
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.remainingMs = this.durationMs
    this.endAt = now + this.durationMs
    this.status = 'running'
    return true
  }

  hit(now: number): boolean {
    this.tick(now)
    if (this.status !== 'running') return false
    this.combo += 1
    this.score += 1
    this.maxCombo = Math.max(this.maxCombo, this.combo)
    return true
  }

  miss(): void {
    if (this.status === 'running') this.combo = 0
  }

  tick(now: number): void {
    if (this.status !== 'running') return
    this.remainingMs = Math.max(0, this.endAt - now)
    if (this.remainingMs === 0) {
      this.status = 'finished'
      this.combo = 0
    }
  }

  snapshot(): ClickerSnapshot {
    return {
      status: this.status,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      remainingMs: this.remainingMs,
    }
  }
}