/**
 * Studio-grade procedural Web Audio soundscape & tactile SFX engine.
 * Zero external audio assets; respects user soundEnabled setting.
 */

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  try {
    return new AudioCtx()
  } catch {
    return null
  }
}

export type ChimeKind =
  | 'complete'
  | 'levelup'
  | 'breath'
  | 'tick'
  | 'stone'
  | 'jar'
  | 'roulette'

export function playGentleChime(kind: ChimeKind = 'complete'): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime

    if (kind === 'tick') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(920, now)
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045)
      gain.gain.setValueAtTime(0.05, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.06)
      setTimeout(() => void ctx.close().catch(() => {}), 200)
      return
    }

    if (kind === 'roulette') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(640, now)
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.03)
      gain.gain.setValueAtTime(0.035, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.045)
      setTimeout(() => void ctx.close().catch(() => {}), 150)
      return
    }

    if (kind === 'jar') {
      // Soft glass clink (2 quick harmonic partials)
      ;[1480, 2217, 1760].forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        const t = now + i * 0.045
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(0.032, t + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.26)
      })
      setTimeout(() => void ctx.close().catch(() => {}), 600)
      return
    }

    const notes =
      kind === 'levelup'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'stone'
          ? [220.0, 329.63, 440.0]
          : kind === 'breath'
            ? [392.0, 523.25]
            : [587.33, 880.0]

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.1)

      gain.gain.setValueAtTime(0.0001, now + i * 0.1)
      gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.1 + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.1 + 0.58)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.1)
      osc.stop(now + i * 0.1 + 0.62)
    })

    setTimeout(() => void ctx.close().catch(() => {}), 1400)
  } catch {
    // Ignore autoplay restrictions
  }
}

/** Crystalline ascending water-droplet plop; blooms into a lush chord at goal. */
export function playWaterDrop(glassCount: number, goalReached: boolean): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    // Rising liquid droplet pitch sweep
    const base = 360 + Math.min(glassCount, 12) * 34
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(base * 0.72, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.11)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.24)

    if (goalReached) {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const chordOsc = ctx.createOscillator()
        const chordGain = ctx.createGain()
        chordOsc.type = 'sine'
        const t = now + 0.14 + i * 0.08
        chordOsc.frequency.setValueAtTime(freq, t)
        chordGain.gain.setValueAtTime(0.0001, t)
        chordGain.gain.exponentialRampToValueAtTime(0.04, t + 0.025)
        chordGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
        chordOsc.connect(chordGain)
        chordGain.connect(ctx.destination)
        chordOsc.start(t)
        chordOsc.stop(t + 0.74)
      })
    }

    setTimeout(() => void ctx.close().catch(() => {}), 1400)
  } catch {
    // Ignore autoplay restrictions
  }
}

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]

/** Lush pentatonic glass-harp / kalimba note for the Zen Ripple Pad. */
export function playZenNote(index: number): void {
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    const freq = PENTATONIC_SCALE[Math.abs(index) % PENTATONIC_SCALE.length] ?? 523.25
    const osc = ctx.createOscillator()
    const overtone = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    overtone.type = 'triangle'
    overtone.frequency.setValueAtTime(freq * 2, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)

    osc.connect(gain)
    overtone.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    overtone.start(now)
    osc.stop(now + 0.95)
    overtone.stop(now + 0.95)

    setTimeout(() => void ctx.close().catch(() => {}), 1100)
  } catch {
    // Ignore autoplay restrictions
  }
}

export type AmbientSoundscapeMode = 'off' | 'rain' | 'ocean' | 'forest' | 'warm'

/**
 * Starts a procedural ambient soundscape (Rain, Ocean waves with slow LFO swell,
 * Forest wind, or Warm Brown Noise) and returns a clean stop() handle.
 */
export function startAmbientSoundscape(mode: Exclude<AmbientSoundscapeMode, 'off'>): () => void {
  const ctx = getAudioContext()
  if (!ctx) return () => {}

  try {
    const bufferSize = ctx.sampleRate * 3
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    let b0 = 0
    let b1 = 0
    let b2 = 0
    let brown = 0
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1
      if (mode === 'warm') {
        brown = (brown + 0.02 * white) / 1.02
        data[i] = brown * 0.65
      } else {
        b0 = 0.997 * b0 + white * 0.029
        b1 = 0.985 * b1 + white * 0.032
        b2 = 0.95 * b2 + white * 0.048
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.16
      }
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = mode === 'forest' ? 'bandpass' : 'lowpass'
    filter.frequency.value =
      mode === 'ocean' ? 360 : mode === 'rain' ? 1250 : mode === 'forest' ? 680 : 260
    if (mode === 'forest') filter.Q.value = 1.4

    const masterGain = ctx.createGain()
    masterGain.gain.value = mode === 'ocean' ? 0.2 : mode === 'warm' ? 0.24 : 0.14

    // Slow LFO surf swell for Ocean & Forest breeze
    if (mode === 'ocean' || mode === 'forest') {
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.type = 'sine'
      lfo.frequency.value = mode === 'ocean' ? 0.12 : 0.18
      lfoGain.gain.value = mode === 'ocean' ? 0.1 : 0.06
      lfo.connect(lfoGain)
      lfoGain.connect(masterGain.gain)
      lfo.start()
    }

    source.connect(filter)
    filter.connect(masterGain)
    masterGain.connect(ctx.destination)
    source.start()

    return () => {
      try {
        source.stop()
      } catch {
        // Ignore already stopped
      }
      void ctx.close().catch(() => {})
    }
  } catch {
    void ctx.close().catch(() => {})
    return () => {}
  }
}
