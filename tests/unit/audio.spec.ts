import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SoundPlayer } from '../../src/services/audio'

interface FakeNode {
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
}

class FakeAudioContext {
  state = 'running'
  currentTime = 10
  oscillators: FakeNode[] = []
  gains: { gain: { linearRampToValueAtTime: ReturnType<typeof vi.fn> } }[] = []
  destination = {}

  createOscillator(): unknown {
    const node = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      start: vi.fn(),
      stop: vi.fn(),
      connect: (gain: unknown) => gain,
    }
    this.oscillators.push(node)
    return node
  }

  createGain(): unknown {
    const gain = {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: () => this.destination,
    }
    this.gains.push(gain)
    return gain
  }

  resume(): Promise<void> {
    return Promise.resolve()
  }
}

let fake: FakeAudioContext
let player: SoundPlayer

beforeEach(() => {
  fake = new FakeAudioContext()
  vi.stubGlobal('AudioContext', vi.fn(() => fake))
  player = new SoundPlayer()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('音效播放音量与时机', () => {
  it('上下文运行时按当前时间立即调度并应用增益包络', () => {
    player.play('bubble')
    expect(fake.oscillators).toHaveLength(1)
    expect(fake.oscillators[0]?.start).toHaveBeenCalledWith(10)
    const peak = fake.gains[0]?.gain.linearRampToValueAtTime.mock.calls[0]
    expect(peak?.[0]).toBeGreaterThanOrEqual(.2)
    expect(peak?.[1]).toBeCloseTo(10.004, 5)
  })

  it('suspended 时先等待恢复，再按恢复后的最新时间播放', async () => {
    fake.state = 'suspended'
    let resolveResume: (() => void) | undefined
    fake.resume = () => new Promise<void>((resolve) => { resolveResume = resolve })
    player.play('hit')
    expect(fake.oscillators).toHaveLength(0)
    fake.currentTime = 42
    fake.state = 'running'
    resolveResume?.()
    await Promise.resolve()
    expect(fake.oscillators).toHaveLength(1)
    expect(fake.oscillators[0]?.start).toHaveBeenCalledWith(42)
  })

  it('恢复失败或仍未运行时保持静默且不抛错', async () => {
    fake.state = 'suspended'
    fake.resume = () => Promise.reject(new Error('blocked'))
    player.play('wood')
    await Promise.resolve()
    await Promise.resolve()
    expect(fake.oscillators).toHaveLength(0)
  })

  it('木鱼叠加高频泛音，成功音为三音上行序列', () => {
    player.play('wood')
    expect(fake.oscillators).toHaveLength(2)
    player.play('success')
    expect(fake.oscillators).toHaveLength(5)
    const starts = fake.oscillators.slice(2).map((node) => node.start.mock.calls[0]?.[0])
    expect(starts).toEqual([10, 10.07, 10.14])
  })

  it.each([
    ['page', .09], ['reveal', .22], ['spin', .18], ['rattle', .05],
  ] as const)('%s 使用独立包络且按当前时间调度', (kind, duration) => {
    player.play(kind)
    expect(fake.oscillators[0]?.start).toHaveBeenCalledWith(10)
    expect(fake.oscillators[0]?.stop).toHaveBeenCalledWith(10 + duration)
  })

  it('结算音为四音序列且恢复期间同类音不堆积', async () => {
    player.play('finish')
    expect(fake.oscillators).toHaveLength(4)
    fake.oscillators.slice(0, 4).forEach((node, index) => {
      expect(node.start.mock.calls[0]?.[0]).toBeCloseTo(10 + index * .055, 5)
    })
    fake.oscillators = []
    fake.state = 'suspended'
    fake.resume = () => Promise.resolve().then(() => { fake.state = 'running' })
    player.play('wood')
    player.play('wood')
    await vi.waitFor(() => expect(fake.oscillators).toHaveLength(2))
  })
})