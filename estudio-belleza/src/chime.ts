/*
 * A soft two-note chime for a new booking request, made with Web Audio (no sound file). Browsers
 * only let a page play sound after a tap, so the context is made inside a tap (`unlock`) and the
 * chime stays silent until then.
 */

type AC = typeof AudioContext
let ctx: AudioContext | null = null

/** Call from a tap: makes the audio context the chime plays on. Answers whether there is sound here. */
export function unlock(): boolean {
  try {
    const Ctor = (globalThis as { AudioContext?: AC; webkitAudioContext?: AC }).AudioContext ?? (globalThis as { webkitAudioContext?: AC }).webkitAudioContext
    if (!Ctor) return false
    ctx ??= new Ctor()
    void ctx.resume()
    return true
  } catch {
    return false
  }
}

export const ready = () => !!ctx

/** Plays the chime when a tap has unlocked sound; otherwise does nothing. */
export function chime() {
  const c = ctx
  if (!c) return
  try {
    void c.resume()
    const t = c.currentTime + 0.02
    for (const [i, freq] of [784, 1175].entries()) {
      const at = t + i * 0.16
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7)
      osc.connect(gain).connect(c.destination)
      osc.start(at)
      osc.stop(at + 0.75)
    }
  } catch {
    // No sound on this device: the notice on screen still shows.
  }
}
