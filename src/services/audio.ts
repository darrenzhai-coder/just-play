export type SoundKind = 'bubble' | 'wood' | 'hit' | 'success'

class SoundPlayer {
  private context: AudioContext | undefined

  private getContext(): AudioContext | undefined {
    try {
      this.context ??= new AudioContext()
      if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined)
      return this.context
    } catch {
      return undefined
    }
  }

  unlock(): void {
    this.getContext()
  }

  play(kind: SoundKind): void {
    const context = this.getContext()
    if (!context) return
    const now = context.currentTime
    if (kind === 'success') {
      ;[523, 659, 784].forEach((frequency, index) => this.tone(context, frequency, now + index * .07, .14, .045))
      return
    }
    const settings = {
      bubble: { frequency: 310, end: 90, duration: .07, volume: .08, type: 'sine' as OscillatorType },
      wood: { frequency: 190, end: 75, duration: .16, volume: .12, type: 'triangle' as OscillatorType },
      hit: { frequency: 480, end: 760, duration: .06, volume: .07, type: 'sine' as OscillatorType },
    }[kind]
    this.tone(context, settings.frequency, now, settings.duration, settings.volume, settings.end, settings.type)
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
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(.001, start + duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + duration)
  }
}

export const soundPlayer = new SoundPlayer()