export type SoundKind = 'bubble' | 'wood' | 'hit' | 'success'

interface ToneSettings {
  frequency: number
  end: number
  duration: number
  volume: number
  type: OscillatorType
}

const toneSettings: Record<Exclude<SoundKind, 'success'>, ToneSettings> = {
  bubble: { frequency: 310, end: 90, duration: .07, volume: .22, type: 'sine' },
  wood: { frequency: 190, end: 75, duration: .16, volume: .38, type: 'triangle' },
  hit: { frequency: 480, end: 760, duration: .06, volume: .2, type: 'sine' },
}

const successNotes = [523, 659, 784]
const successVolume = .18

export class SoundPlayer {
  private context: AudioContext | undefined

  private getContext(): AudioContext | undefined {
    try {
      this.context ??= new AudioContext()
      return this.context
    } catch {
      return undefined
    }
  }

  unlock(): void {
    const context = this.getContext()
    if (context?.state === 'suspended') void context.resume().catch(() => undefined)
  }

  play(kind: SoundKind): void {
    const context = this.getContext()
    if (!context) return
    if (context.state === 'suspended') {
      // 恢复后再按最新时间轴调度，避免声音延迟、丢失或堆积齐响
      void context.resume().then(() => {
        if (context.state === 'running') this.emit(context, kind)
      }).catch(() => undefined)
      return
    }
    this.emit(context, kind)
  }

  private emit(context: AudioContext, kind: SoundKind): void {
    const now = context.currentTime
    if (kind === 'success') {
      successNotes.forEach((frequency, index) => {
        this.tone(context, frequency, now + index * .07, .14, successVolume)
      })
      return
    }
    const settings = toneSettings[kind]
    this.tone(context, settings.frequency, now, settings.duration, settings.volume, settings.end, settings.type)
    if (kind === 'wood') {
      // 叠加高频泛音，让敲击声在小扬声器上也能听清
      this.tone(context, 880, now, .06, settings.volume * .4, 420)
    }
  }

  private tone(
    context: AudioContext, frequency: number, start: number, duration: number,
    volume: number, endFrequency = frequency, type: OscillatorType = 'sine',
  ): void {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, start)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + .004)
    gain.gain.exponentialRampToValueAtTime(.001, start + duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + duration)
  }
}

export const soundPlayer = new SoundPlayer()