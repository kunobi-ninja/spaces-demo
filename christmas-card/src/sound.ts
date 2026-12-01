import { TUNES, type Mood } from '../film.mdx/src/tunes'

/*
 * The card's music on the page: one carol, synthesised with Web Audio, scheduled from the card's
 * start so it lines up with the animation; the party carol gets drums, claps, sleigh bells and a
 * bouncing bass. Nothing plays until the person turns sound on.
 */
let ctx: AudioContext | null = null
let out: GainNode | null = null

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function context() {
  if (!ctx && typeof AudioContext !== 'undefined') {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.5
    out.connect(ctx.destination)
  }
  return ctx
}

function tone(ac: AudioContext, dest: AudioNode, midi: number, at: number, length: number, voice: string, level: number) {
  const g = ac.createGain()
  g.connect(dest)
  const partials = voice === 'glow' ? [[1, 1], [2, 0.18]] : voice === 'box' ? [[1, 1], [4, 0.22], [6.2, 0.08]] : [[1, 1], [2.76, 0.35], [5.4, 0.16]]
  const decay = voice === 'glow' ? length * 1.1 : voice === 'box' ? 0.9 : 1.4
  const attack = voice === 'glow' ? 0.12 : 0.004
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(level, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  for (const [ratio, amp] of partials) {
    const o = ac.createOscillator()
    o.type = voice === 'glow' ? 'triangle' : 'sine'
    o.frequency.value = hz(midi) * ratio
    const pg = ac.createGain()
    pg.gain.value = amp
    o.connect(pg).connect(g)
    o.start(at)
    o.stop(at + attack + decay + 0.05)
  }
}

let noiseBuffer: AudioBuffer | null = null
function noise(ac: AudioContext) {
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    let s = 7
    for (let i = 0; i < data.length; i++) data[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1
  }
  return noiseBuffer
}

/** A burst of filtered noise: a clap, a snare, a hi-hat or a shake of sleigh bells. */
function hiss(ac: AudioContext, dest: AudioNode, at: number, type: BiquadFilterType, freq: number, decay: number, level: number) {
  const src = ac.createBufferSource()
  src.buffer = noise(ac)
  const f = ac.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(level, at + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay)
  src.connect(f).connect(g).connect(dest)
  src.start(at, Math.random() * 0.5)
  src.stop(at + decay + 0.02)
}

function kick(ac: AudioContext, dest: AudioNode, at: number, level: number) {
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.frequency.setValueAtTime(150, at)
  o.frequency.exponentialRampToValueAtTime(45, at + 0.12)
  g.gain.setValueAtTime(level, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.25)
  o.connect(g).connect(dest)
  o.start(at)
  o.stop(at + 0.3)
}

function pluck(ac: AudioContext, dest: AudioNode, midi: number, at: number, length: number, level: number) {
  const o = ac.createOscillator()
  o.type = 'triangle'
  o.frequency.value = hz(midi)
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(level, at + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  o.connect(g).connect(dest)
  o.start(at)
  o.stop(at + length + 0.05)
}

/** The party groove for one bar: kick, clap and snare, hi-hats, sleigh bells and a bouncing bass (the film plays the same, see carol.ts). */
function groove(ac: AudioContext, dest: AudioNode, root: number, start: number, beat: number, beats: number, keep: (at: number) => boolean) {
  ;[root, root + 12, root + 7, root + 12].forEach((m, i) => { const at = start + i * beat; if (keep(at)) pluck(ac, dest, m, at, beat * 0.45, i % 2 ? 0.16 : 0.22) })
  for (let i = 0; i < beats; i++) {
    const at = start + i * beat
    const off = at + beat / 2
    if (keep(at)) {
      if (i % 2 === 0) kick(ac, dest, at, 0.55)
      else { hiss(ac, dest, at, 'bandpass', 1300, 0.12, 0.28); hiss(ac, dest, at, 'highpass', 2500, 0.16, 0.12) }
      hiss(ac, dest, at, 'bandpass', 6500, 0.05, 0.07)
    }
    if (keep(off)) { hiss(ac, dest, off, 'highpass', 7000, 0.04, 0.09); hiss(ac, dest, off, 'bandpass', 6500, 0.06, 0.1) }
  }
  const pickup = start + 2.5 * beat
  if (keep(pickup)) kick(ac, dest, pickup, 0.3)
}

let stopAt: (() => void) | null = null

/** Plays `mood` from `offset` seconds into the card, for at most `length` seconds. */
export function play(mood: Mood, offset: number, length: number) {
  stop()
  const ac = context()
  if (!ac || !out) return
  void ac.resume()
  const bus = ac.createGain()
  bus.connect(out)
  const tune = TUNES[mood]
  const beat = 60 / tune.bpm
  const start = ac.currentTime + 0.05 - offset
  const end = start + length
  let t = 0
  for (const [midi, beats] of tune.melody) {
    const at = start + t * beat
    if (midi && at >= ac.currentTime && at < end - 0.2) tone(ac, bus, midi, at, beats * beat, tune.voice, 0.32)
    t += beats
  }
  const keep = (at: number) => at >= ac.currentTime && at < end - 0.3
  const bars = Math.ceil(length / (tune.beatsPerBar * beat)) + 1
  for (let bar = 0; bar < bars; bar++) {
    const at = start + bar * tune.beatsPerBar * beat
    const root = tune.bass[bar % tune.bass.length]
    if (tune.party) groove(ac, bus, root, at, beat, tune.beatsPerBar, keep)
    else if (bar < tune.bass.length && at >= ac.currentTime && at < end - 0.5) tone(ac, bus, root, at, tune.beatsPerBar * beat, 'glow', 0.12)
  }
  bus.gain.setValueAtTime(1, Math.max(ac.currentTime, end - 1.5))
  bus.gain.linearRampToValueAtTime(0, end)
  stopAt = () => {
    bus.gain.cancelScheduledValues(ac.currentTime)
    bus.gain.setValueAtTime(bus.gain.value, ac.currentTime)
    bus.gain.linearRampToValueAtTime(0, ac.currentTime + 0.15)
    setTimeout(() => bus.disconnect(), 300)
  }
}

export function stop() {
  stopAt?.()
  stopAt = null
}
