export type PomodoroMode = 'work' | 'break'
export type PomodoroStatus = 'idle' | 'running' | 'paused' | 'completed'
export interface PomodoroSnapshot {
  mode: PomodoroMode
  status: PomodoroStatus
  remainingMs: number
  endAt: number | null
}

const maxDurationMs = 120 * 60 * 1000
export function isValidMinutes(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 120
}
export function isPomodoroSnapshot(value: unknown): value is PomodoroSnapshot {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<PomodoroSnapshot>
  const validEnd = typeof state.endAt === 'number' && Number.isFinite(state.endAt)
  return (state.mode === 'work' || state.mode === 'break')
    && ['idle', 'running', 'paused', 'completed'].includes(state.status ?? '')
    && typeof state.remainingMs === 'number' && Number.isFinite(state.remainingMs)
    && state.remainingMs >= 0 && state.remainingMs <= maxDurationMs
    && (state.status === 'running' ? validEnd : state.endAt === null)
}

export class PomodoroTimer {
  private workMinutes: number
  private breakMinutes: number
  private mode: PomodoroMode = 'work'
  private status: PomodoroStatus = 'idle'
  private remainingMs: number
  private endAt: number | null = null

  constructor(workMinutes = 25, breakMinutes = 5) {
    if (!isValidMinutes(workMinutes) || !isValidMinutes(breakMinutes)) throw new RangeError('时长需为 1–120 分钟整数')
    this.workMinutes = workMinutes
    this.breakMinutes = breakMinutes
    this.remainingMs = workMinutes * 60000
  }

  start(now: number): boolean {
    if (this.status === 'running') return false
    if (this.status === 'completed') this.remainingMs = this.durationFor(this.mode)
    this.endAt = now + this.remainingMs
    this.status = 'running'
    return true
  }

  pause(now: number): boolean {
    if (this.status !== 'running') return false
    this.tick(now)
    if (this.remainingMs === 0) return false
    this.status = 'paused'
    this.endAt = null
    return true
  }

  reset(): void {
    this.status = 'idle'
    this.endAt = null
    this.remainingMs = this.durationFor(this.mode)
  }

  switchMode(mode: PomodoroMode): void {
    this.mode = mode
    this.reset()
  }

  configure(workMinutes: number, breakMinutes: number): void {
    if (!isValidMinutes(workMinutes) || !isValidMinutes(breakMinutes)) throw new RangeError('时长需为 1–120 分钟整数')
    this.workMinutes = workMinutes
    this.breakMinutes = breakMinutes
    this.reset()
  }

  tick(now: number): void {
    if (this.status !== 'running' || this.endAt === null) return
    this.remainingMs = Math.max(0, this.endAt - now)
    if (this.remainingMs === 0) {
      this.status = 'completed'
      this.endAt = null
    }
  }

  restore(state: PomodoroSnapshot): void {
    this.mode = state.mode
    this.status = state.status
    this.remainingMs = state.remainingMs
    this.endAt = state.endAt
  }

  snapshot(): PomodoroSnapshot {
    return { mode: this.mode, status: this.status, remainingMs: this.remainingMs, endAt: this.endAt }
  }

  private durationFor(mode: PomodoroMode): number {
    return (mode === 'work' ? this.workMinutes : this.breakMinutes) * 60000
  }
}