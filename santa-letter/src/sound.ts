/*
 * Small synthesised sounds (no audio files): sleigh bells for the flight, a chime per line of the
 * reply and a thump for the stamp. Sound is off until the person turns it on.
 */

let audio: AudioContext | null = null

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  audio ??= new Ctor()
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

function tone(freq: number, at: number, length: number, gain: number, type: OscillatorType = 'sine') {
  const ctx = context()
  if (!ctx) return
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(g).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

/** A shake of sleigh bells. */
export function bells(times = 6) {
  for (let i = 0; i < times; i++) {
    const at = i * 0.12 + (i % 2) * 0.03
    tone(2350 + (i % 3) * 180, at, 0.25, 0.05, 'triangle')
    tone(3520 + (i % 2) * 260, at + 0.01, 0.18, 0.025, 'sine')
  }
}

/** One soft chime, higher for each step. */
export function chime(step = 0) {
  const scale = [784, 880, 988, 1175, 1319, 1568]
  tone(scale[step % scale.length], 0, 0.9, 0.06, 'sine')
  tone(scale[step % scale.length] * 2, 0, 0.4, 0.015, 'sine')
}

/** The stamp landing, then a little fanfare. */
export function stamp() {
  tone(110, 0, 0.25, 0.25, 'sine')
  tone(80, 0, 0.3, 0.2, 'triangle')
  ;[1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.15 + i * 0.09, 0.6, 0.05, 'triangle'))
}

export function closeAudio() {
  void audio?.close()
  audio = null
}
