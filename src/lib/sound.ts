/**
 * Optional, ultra-gentle Web Audio sine chime.
 * Off by default to respect the PRD's calm-first design principle.
 * Requires zero external audio assets.
 */
export function playGentleChime(kind: 'complete' | 'levelup' | 'breath' = 'complete'): void {
  if (typeof window === 'undefined') return
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes =
      kind === 'levelup'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'breath'
          ? [392.0, 523.25]
          : [587.33, 880.0]

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.11)

      gain.gain.setValueAtTime(0.0001, now + i * 0.11)
      gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.11 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.6)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.11)
      osc.stop(now + i * 0.11 + 0.65)
    })

    setTimeout(() => {
      void ctx.close().catch(() => {})
    }, 1500)
  } catch {
    // Gracefully ignore autoplay restrictions
  }
}
