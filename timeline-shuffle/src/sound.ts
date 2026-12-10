// Every sound is made live with Web Audio, no recorded files: a soft pluck per card flip, a chime for a
// card in place, a low note for one that moves and a small fanfare for the result. Sound starts off.

export const createSfx = () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let ctx: any = null
  let master: any = null
  let muted = true
  const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

  const note = (n: number, at: number, gain = 0.12, dur = 0.4, type = 'triangle') => {
    const o = ctx.createOscillator()
    const v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(midi(n), at)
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
    play(name: 'place' | 'flip' | 'right' | 'move' | 'fanfare' | 'join') {
      if (!ctx || muted) return
      const t = ctx.currentTime + 0.01
      if (name === 'place') note(79, t, 0.1, 0.18, 'sine')
      else if (name === 'join') [76, 83].forEach((n, i) => note(n, t + i * 0.08, 0.1, 0.25))
      else if (name === 'flip') note(88, t, 0.05, 0.08, 'square')
      else if (name === 'right') [79, 86].forEach((n, i) => note(n, t + i * 0.09, 0.12, 0.5))
      else if (name === 'move') note(55, t, 0.12, 0.35)
      else if (name === 'fanfare')
        [[67, 71, 74], [69, 72, 76], [71, 74, 79], [74, 79, 83]].forEach((ch, i) => ch.forEach((n) => note(n, t + i * 0.2, 0.08, i === 3 ? 1.6 : 0.4)))
    },
    dispose() {
      if (ctx) ctx.close()
    },
  }
}

export type Sfx = ReturnType<typeof createSfx>
