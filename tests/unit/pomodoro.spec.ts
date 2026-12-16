import { describe, expect, it } from 'vitest'
import { isPomodoroSnapshot, isValidMinutes, PomodoroTimer, type PomodoroSnapshot } from '../../src/modules/pomodoro'

describe('番茄钟时间戳状态机', () => {
  it('开始计时并防止重复启动', () => {
    const timer = new PomodoroTimer()
    expect(timer.start(1000)).toBe(true)
    expect(timer.snapshot()).toMatchObject({ status: 'running', remainingMs: 1500000, endAt: 1501000 })
    expect(timer.start(2000)).toBe(false)
    expect(timer.snapshot().endAt).toBe(1501000)
  })

  it('暂停保留剩余时间，继续后重建结束时间', () => {
    const timer = new PomodoroTimer()
    timer.start(0)
    expect(timer.pause(60000)).toBe(true)
    expect(timer.snapshot()).toMatchObject({ status: 'paused', remainingMs: 1440000, endAt: null })
    timer.tick(500000)
    expect(timer.snapshot().remainingMs).toBe(1440000)
    timer.start(600000)
    expect(timer.snapshot().endAt).toBe(2040000)
  })

  it('即使跳过中间计时也按时间戳准确结束', () => {
    const timer = new PomodoroTimer(1, 5)
    timer.start(10000)
    timer.tick(30000)
    expect(timer.snapshot().remainingMs).toBe(40000)
    timer.tick(70000)
    expect(timer.snapshot()).toMatchObject({ status: 'completed', remainingMs: 0, endAt: null })
  })

  it('重置当前阶段并可切换工作与休息', () => {
    const timer = new PomodoroTimer()
    timer.start(0)
    timer.pause(1000)
    timer.reset()
    expect(timer.snapshot()).toMatchObject({ mode: 'work', status: 'idle', remainingMs: 1500000 })
    timer.switchMode('break')
    expect(timer.snapshot()).toMatchObject({ mode: 'break', status: 'idle', remainingMs: 300000 })
  })

  it('恢复运行快照后按原结束时间继续', () => {
    const timer = new PomodoroTimer()
    const saved: PomodoroSnapshot = { mode: 'work', status: 'running', remainingMs: 1500000, endAt: 90000 }
    timer.restore(saved)
    timer.tick(30000)
    expect(timer.snapshot()).toMatchObject({ status: 'running', remainingMs: 60000, endAt: 90000 })
    timer.tick(90001)
    expect(timer.snapshot().status).toBe('completed')
  })

  it('校验自定义时长和持久化字段', () => {
    expect(isValidMinutes(1)).toBe(true)
    expect(isValidMinutes(120)).toBe(true)
    expect(isValidMinutes(0)).toBe(false)
    expect(isValidMinutes(1.5)).toBe(false)
    expect(() => new PomodoroTimer(121, 5)).toThrow(RangeError)
    expect(isPomodoroSnapshot({ mode: 'work', status: 'running', remainingMs: 100, endAt: null })).toBe(false)
    expect(isPomodoroSnapshot({ mode: 'break', status: 'paused', remainingMs: 100, endAt: null })).toBe(true)
    expect(isPomodoroSnapshot({ mode: 'other', status: 'idle', remainingMs: 100, endAt: null })).toBe(false)
  })
})