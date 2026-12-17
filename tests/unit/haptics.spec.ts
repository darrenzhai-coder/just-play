import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { vibrate } from '../../src/services/haptics'

const vibrateMock = vi.fn()

describe('统一震动反馈', () => {
  beforeEach(() => {
    vibrateMock.mockReset()
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrateMock })
  })

  afterEach(() => vi.restoreAllMocks())

  it('独立开关关闭时不震动', () => {
    vibrate(10, false)
    expect(vibrateMock).not.toHaveBeenCalled()
  })

  it('开启且页面可见时传递震动节奏', () => {
    vibrate([8, 20, 8], true)
    expect(vibrateMock).toHaveBeenCalledWith([8, 20, 8])
  })

  it('页面隐藏时不震动', () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    vibrate(10, true)
    expect(vibrateMock).not.toHaveBeenCalled()
  })

  it('设备拒绝震动时静默降级', () => {
    vibrateMock.mockImplementation(() => { throw new Error('blocked') })
    expect(() => vibrate(10, true)).not.toThrow()
  })
})