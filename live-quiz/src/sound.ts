// Every sound is made live with Web Audio: plucked synths and a short loop written for this demo,
// no recorded files. Sound starts off; the page turns it on only when someone asks for it.

/** The question loop: a bass note and an arpeggio per bar, [bass midi note, arpeggio midi notes]. */
const LOOP: [number, number[]][] = [
  [45, [69, 72, 76, 72]],
  [41, [69, 72, 77, 72]],
  [43, [67, 71, 74, 71]],
  [40, [68, 71, 76, 71]],
]

export const createSfx = () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let ctx: any = null
  let master: any = null
  let musicBus: any = null
  let muted = true
  let seq: any = null
  let step = 0
  let nextTime = 0
  const STEP = 60 / 132 / 2
  const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

  /** A plucked note: a filtered sawtooth that closes quickly. */
  const pluck = (freq: number, at: number, { gain = 0.16, dur = 0.35, type = 'sawtooth', dest }: { gain?: number; dur?: number; type?: string; dest?: any } = {}) => {
    const o = ctx.createOscillator()
    const f = ctx.createBiquadFilter()
    const v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    f.type = 'lowpass'
    f.frequency.setValueAtTime(freq * 6, at)
    f.frequency.exponentialRampToValueAtTime(freq * 1.2, at + dur)
    v.gain.setValueAtTime(0, at)
    v.gain.linearRampToValueAtTime(gain, at + 0.006)
    v.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(f).connect(v).connect(dest || master)
    o.start(at)
    o.stop(at + dur + 0.05)
  }
  /** A soft hi-hat: a short burst of filtered noise. */
  const hat = (at: number, gain = 0.04) => {
    const len = Math.ceil(ctx.sampleRate * 0.05)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const s = ctx.createBufferSource()
    s.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = 7000
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
    s.connect(f).connect(g).connect(musicBus)
    s.start(at)
    s.stop(at + 0.06)
  }
  const schedule = () => {
    while (nextTime < ctx.currentTime + 0.15) {
      const [bass, arp] = LOOP[Math.floor(step / 8) % LOOP.length]
      if (step % 4 === 0) pluck(midi(bass), nextTime, { gain: 0.2, dur: 0.5, type: 'triangle', dest: musicBus })
      pluck(midi(arp[step % 4]), nextTime, { gain: 0.07, dur: 0.22, dest: musicBus })
      if (step % 2 === 1) hat(nextTime)
      nextTime += STEP
      step++
    }
  }
  return {
    unlock() {
      if (!ctx) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext
        if (!AC) return false
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = muted ? 0 : 1
        master.connect(ctx.destination)
        musicBus = ctx.createGain()
        musicBus.gain.value = 0.4
        musicBus.connect(master)
      }
      if (ctx.state === 'suspended') ctx.resume()
      return true
    },
    setMuted(m: boolean) {
      muted = m
      if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
    },
    music(on: boolean) {
      if (!ctx) return
      if (on && !seq) {
        step = 0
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
      if (name === 'select') pluck(midi(84), t, { gain: 0.12, dur: 0.18, type: 'square' })
      else if (name === 'join') [76, 83].forEach((n, i) => pluck(midi(n), t + i * 0.07, { gain: 0.1, dur: 0.2, type: 'square' }))
      else if (name === 'tick') pluck(midi(91), t, { gain: 0.05, dur: 0.06, type: 'square' })
      else if (name === 'go') [64, 71, 76].forEach((n, i) => pluck(midi(n), t + i * 0.09, { gain: 0.14, dur: 0.3 }))
      else if (name === 'reveal') [72, 79, 84, 88].forEach((n, i) => pluck(midi(n), t + i * 0.07, { gain: 0.13, dur: 0.4, type: 'triangle' }))
      else if (name === 'right') [79, 84].forEach((n, i) => pluck(midi(n), t + i * 0.1, { gain: 0.14, dur: 0.35, type: 'triangle' }))
      else if (name === 'wrong') [52, 49].forEach((n, i) => pluck(midi(n), t + i * 0.14, { gain: 0.14, dur: 0.3, type: 'square' }))
      else if (name === 'fanfare')
        [[60, 64, 67], [62, 65, 69], [64, 67, 72], [67, 72, 76]].forEach((ch, i) =>
          ch.forEach((n) => pluck(midi(n), t + i * 0.22, { gain: 0.09, dur: i === 3 ? 1.6 : 0.4, type: 'triangle' })),
        )
    },
    dispose() {
      if (seq) clearInterval(seq)
      if (ctx) ctx.close()
    },
  }
}

export type Sfx = ReturnType<typeof createSfx>
