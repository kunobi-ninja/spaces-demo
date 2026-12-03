/* Tiny synthesized sounds, off until the player turns them on. Nothing is downloaded. */

let ctx: AudioContext | null = null
let on = false

export function setSound(enabled: boolean) {
  on = enabled
  if (!enabled) return
  if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext()
  if (ctx?.state === 'suspended') void ctx.resume()
}

export function closeAudio() {
  void ctx?.close()
  ctx = null
}

function ready() {
  return on && ctx && ctx.state === 'running' ? ctx : null
}

function tone(freq: number, at: number, length: number, type: OscillatorType, volume: number, slideTo?: number) {
  const a = ready()
  if (!a) return
  const t = a.currentTime + at
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + length)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + length + 0.02)
}

/** A bright blip that climbs with the combo. */
export function sfxCatch(combo: number) {
  const base = 523 * Math.pow(2, Math.min(combo, 12) / 12)
  tone(base, 0, 0.09, 'triangle', 0.07)
  tone(base * 1.5, 0.06, 0.12, 'triangle', 0.05)
}

export function sfxCoal() {
  tone(180, 0, 0.3, 'sawtooth', 0.06, 60)
}

export function sfxStar() {
  ;[784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.18, 'sine', 0.05))
}

export function sfxEnd() {
  ;[659, 659, 659, 784, 523, 587, 659].forEach((f, i) => tone(f, i * 0.13, 0.16, 'square', 0.03))
}
