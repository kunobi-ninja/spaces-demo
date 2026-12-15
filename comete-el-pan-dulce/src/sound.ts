/* Tiny sounds made in the browser, off until the player turns them on. Nothing is downloaded. */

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

function tone(freq: number, at: number, length: number, type: OscillatorType, volume: number, slideTo?: number) {
  const a = on && ctx?.state === 'running' ? ctx : null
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

/** A crunchy chomp that climbs with the streak. */
export function sfxChomp(streak: number) {
  const base = 330 * Math.pow(2, Math.min(streak, 12) / 12)
  tone(base, 0, 0.06, 'square', 0.04, base * 0.7)
  tone(base * 1.5, 0.05, 0.08, 'triangle', 0.05)
}

export function sfxCoal() {
  tone(160, 0, 0.35, 'sawtooth', 0.06, 50)
}

/** A treat bouncing off a closed mouth. */
export function sfxBounce() {
  tone(520, 0, 0.08, 'sine', 0.04, 760)
}

export function sfxStar() {
  ;[784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.18, 'sine', 0.05))
}

export function sfxEnd() {
  ;[523, 659, 784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.15, 'square', 0.03))
}
