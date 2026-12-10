// Every sound is made live with Web Audio for this demo: short synth blips, no recorded files.
// Sound starts off; the page turns it on only when someone asks for it.

export type SoundName = 'join' | 'nudge' | 'lock' | 'go' | 'tick' | 'pop' | 'drop' | 'fanfare'

export const createSfx = () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let ctx: any = null
  let master: any = null
  let muted = true
  const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

  const note = (n: number, at: number, { gain = 0.12, dur = 0.25, type = 'triangle', slide = 0 } = {}) => {
    const o = ctx.createOscillator()
    const v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(midi(n), at)
    if (slide) o.frequency.exponentialRampToValueAtTime(midi(n + slide), at + dur)
    v.gain.setValueAtTime(0, at)
    v.gain.linearRampToValueAtTime(gain, at + 0.008)
    v.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(v).connect(master)
    o.start(at)
    o.stop(at + dur + 0.05)
  }

  return {
    unlock() {
      if (!ctx) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext
        if (!AC) return
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = muted ? 0 : 1
        master.connect(ctx.destination)
      }
      if (ctx.state === 'suspended') ctx.resume()
    },
    setMuted(m: boolean) {
      muted = m
      if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
    },
    /** `pitch` moves a pop up or down, so guesses landing along the line climb with their value. */
    play(name: SoundName, pitch = 0) {
      if (!ctx || muted) return
      const t = ctx.currentTime + 0.01
      if (name === 'join') [76, 83].forEach((n, i) => note(n, t + i * 0.07, { type: 'square', gain: 0.08, dur: 0.18 }))
      else if (name === 'nudge') note(88, t, { type: 'sine', gain: 0.06, dur: 0.05 })
      else if (name === 'lock') [72, 79].forEach((n, i) => note(n, t + i * 0.06, { gain: 0.14, dur: 0.22 }))
      else if (name === 'go') [64, 71, 76].forEach((n, i) => note(n, t + i * 0.09, { type: 'sawtooth', gain: 0.07, dur: 0.3 }))
      else if (name === 'tick') note(91, t, { type: 'square', gain: 0.04, dur: 0.05 })
      else if (name === 'pop') note(67 + Math.round(pitch * 17), t, { type: 'sine', gain: 0.12, dur: 0.14, slide: 5 })
      else if (name === 'drop') {
        note(84, t, { type: 'sine', gain: 0.1, dur: 0.5, slide: -24 })
        ;[72, 76, 79, 84].forEach((n, i) => note(n, t + 0.45 + i * 0.07, { gain: 0.12, dur: 0.4 }))
      } else if (name === 'fanfare')
        [[60, 64, 67], [62, 65, 69], [64, 67, 72], [67, 72, 76]].forEach((ch, i) => ch.forEach((n) => note(n, t + i * 0.22, { gain: 0.08, dur: i === 3 ? 1.4 : 0.35 })))
    },
    dispose() {
      if (ctx) ctx.close()
    },
  }
}
