// Every sound is made live with Web Audio: bells and a music box, no recorded files.
// Sound starts off; the page turns it on only when someone asks for it.

/* The chorus of "Jingle Bells" (James Lord Pierpont, 1857, public domain): [midi note, beats]. */
const TUNE: [number, number][] = [
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
]

export const createSfx = () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let ctx: any = null
  let master: any = null
  let musicBus: any = null
  let muted = true
  let seq: any = null
  let note = 0
  let nextTime = 0
  const BEAT = 60 / 150
  const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

  /** A struck bell: a fundamental and two inharmonic partials that ring out. */
  const bell = (freq: number, at: number, { gain = 0.2, dur = 1.2, dest }: { gain?: number; dur?: number; dest?: any } = {}) => {
    for (const [ratio, g] of [[1, 1], [2.76, 0.32], [5.4, 0.12]] as const) {
      const o = ctx.createOscillator()
      const v = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(freq * ratio, at)
      v.gain.setValueAtTime(0, at)
      v.gain.linearRampToValueAtTime(gain * g, at + 0.005)
      v.gain.exponentialRampToValueAtTime(0.0001, at + dur / ratio)
      o.connect(v).connect(dest || master)
      o.start(at)
      o.stop(at + dur + 0.05)
    }
  }
  /** Sleigh bells: a short shake of bright filtered noise. */
  const jingle = (at: number, dur = 0.25, gain = 0.08) => {
    const len = Math.ceil(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / 90))
    const s = ctx.createBufferSource()
    s.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = 6000
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    s.connect(f).connect(g).connect(master)
    s.start(at)
    s.stop(at + dur)
  }
  const schedule = () => {
    while (nextTime < ctx.currentTime + 0.15) {
      const [n, beats] = TUNE[note % TUNE.length]
      bell(midi(n), nextTime, { gain: 0.16, dur: 0.9, dest: musicBus })
      if (note % 2 === 0) bell(midi(n - 24), nextTime, { gain: 0.08, dur: 1.2, dest: musicBus })
      nextTime += beats * BEAT
      note++
    }
  }
  return {
    unlock() {
      if (!ctx) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext
        if (!AC) return false
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = muted ? 0 : 0.5
        master.connect(ctx.destination)
        musicBus = ctx.createGain()
        musicBus.gain.value = 0.35
        musicBus.connect(master)
      }
      if (ctx.state === 'suspended') ctx.resume()
      return true
    },
    setMuted(m: boolean) {
      muted = m
      if (master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.05)
    },
    music(on: boolean) {
      if (!ctx) return
      if (on && !seq) {
        note = 0
        nextTime = ctx.currentTime + 0.05
        seq = setInterval(schedule, 40)
      } else if (!on && seq) {
        clearInterval(seq)
        seq = null
      }
    },
    play(name: string) {
      if (!ctx || muted) return
      const t = ctx.currentTime + 0.01
      if (name === 'select') bell(midi(88), t, { gain: 0.14, dur: 0.6 })
      else if (name === 'tick') bell(midi(96), t, { gain: 0.05, dur: 0.15 })
      else if (name === 'go') {
        bell(midi(79), t, { gain: 0.18 })
        bell(midi(84), t + 0.12, { gain: 0.18 })
        jingle(t, 0.4)
      } else if (name === 'whoosh') jingle(t, 0.8, 0.1)
      else if (name === 'reveal') {
        ;[72, 76, 79, 84].forEach((n, i) => bell(midi(n), t + i * 0.08, { gain: 0.16 }))
        jingle(t + 0.2, 0.5)
      } else if (name === 'fanfare') {
        ;[[72, 76, 79], [74, 77, 81], [76, 79, 84], [79, 84, 88]].forEach((ch, i) => ch.forEach((n) => bell(midi(n), t + i * 0.2, { gain: 0.12, dur: i === 3 ? 2.4 : 0.9 })))
        jingle(t + 0.6, 1.2, 0.12)
      }
    },
    dispose() {
      if (seq) clearInterval(seq)
      if (ctx) ctx.close()
    },
  }
}

export type Sfx = ReturnType<typeof createSfx>
