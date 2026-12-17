export type SoundKind =
  | 'bubble' | 'wood' | 'hit' | 'success'
  | 'page' | 'reveal' | 'finish' | 'spin' | 'rattle'

interface ToneSettings {
  frequency: number
  end: number
  duration: number
  volume: number
  type: OscillatorType
}

const toneSettings: Record<Exclude<SoundKind, 'success' | 'finish'>, ToneSettings> = {
  bubble: { frequency: 310, end: 90, duration: .07, volume: .22, type: 'sine' },
  wood: { frequency: 190, end: 75, duration: .16, volume: .38, type: 'triangle' },
  hit: { frequency: 480, end: 760, duration: .06, volume: .2, type: 'sine' },
  page: { frequency: 240, end: 520, duration: .09, volume: .14, type: 'triangle' },
  reveal: { frequency: 392, end: 784, duration: .22, volume: .16, type: 'sine' },
  spin: { frequency: 120, end: 260, duration: .18, volume: .12, type: 'sawtooth' },
  rattle: { frequency: 180, end: 120, duration: .05, volume: .1, type: 'square' },
}

const successNotes = [523, 659, 784]
const finishNotes = [392, 523, 659, 880]
const successVolume = .18

export class SoundPlayer {
  private context: AudioContext | undefined
  private pendingKinds = new Set<SoundKind>()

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
      if (this.pendingKinds.has(kind)) return
      this.pendingKinds.add(kind)
      void context.resume().then(() => {
        this.pendingKinds.delete(kind)
        if (context.state === 'running') this.emit(context, kind)
      }).catch(() => { this.pendingKinds.delete(kind) })
      return
    }
    this.emit(context, kind)
  }

  private emit(context: AudioContext, kind: SoundKind): void {
    const now = context.currentTime
    if (kind === 'success' || kind === 'finish') {
      const notes = kind === 'success' ? successNotes : finishNotes
      const spacing = kind === 'success' ? .07 : .055
      notes.forEach((frequency, index) => {
        this.tone(context, frequency, now + index * spacing, .18, successVolume)
      })
      return
    }
    const settings = toneSettings[kind]
    this.tone(
      context, settings.frequency, now, settings.duration,
      settings.volume, settings.end, settings.type,
    )
    if (kind === 'wood') this.tone(context, 880, now, .06, settings.volume * .4, 420)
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