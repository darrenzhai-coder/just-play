import { describe, expect, it } from 'vitest'
import { ClickerGame } from '../../src/modules/clicker'

describe('解压点击器核心逻辑', () => {
  it('开始后计分、累计连击与最高连击', () => {
    const game = new ClickerGame()
    expect(game.start(1000)).toBe(true)
    expect(game.hit(1100)).toBe(true)
    game.hit(1200)
    game.hit(1300)
    expect(game.snapshot()).toMatchObject({ status: 'running', score: 3, combo: 3, maxCombo: 3 })
    game.miss()
    game.hit(1400)
    expect(game.snapshot()).toMatchObject({ score: 4, combo: 1, maxCombo: 3 })
  })

  it('运行中重复启动不会重置得分或结束时间', () => {
    const game = new ClickerGame(30)
    game.start(0)
    game.hit(100)
    expect(game.start(200)).toBe(false)
    game.tick(29999)
    expect(game.snapshot()).toMatchObject({ score: 1, status: 'running', remainingMs: 1 })
  })

  it('倒计时基于时间戳并在结束时停止计分', () => {
    const game = new ClickerGame(30)
    game.start(5000)
    game.tick(20000)
    expect(game.snapshot().remainingMs).toBe(15000)
    game.tick(35000)
    expect(game.snapshot()).toMatchObject({ status: 'finished', remainingMs: 0, combo: 0 })
    expect(game.hit(35001)).toBe(false)
    expect(game.snapshot().score).toBe(0)
  })

  it('结束后可以重玩并清空本局数据', () => {
    const game = new ClickerGame(1)
    game.start(0)
    game.hit(100)
    game.tick(1000)
    expect(game.start(2000)).toBe(true)
    expect(game.snapshot()).toMatchObject({ status: 'running', score: 0, combo: 0, maxCombo: 0, remainingMs: 1000 })
  })

  it('结束边界不再接受命中', () => {
    const game = new ClickerGame(1)
    game.start(0)
    expect(game.hit(999)).toBe(true)
    expect(game.hit(1000)).toBe(false)
    expect(game.snapshot().score).toBe(1)
  })
})