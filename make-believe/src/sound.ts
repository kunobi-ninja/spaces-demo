// Every sound is made live with Web Audio for this demo: short plucked chimes, no recorded files.
// Sound starts off; the page turns it on only when someone asks for it.

const TUNES: Record<string, [number[], string, number]> = {
  join: [[76, 83], 'square', 0.07],
  lock: [[72, 79], 'triangle', 0.08],
  start: [[64, 69, 76], 'triangle', 0.1],
  fooled: [[55, 52], 'square', 0.16],
  truth: [[72, 76, 79, 84], 'triangle', 0.08],
  fanfare: [[60, 64, 67, 72, 76, 79, 84], 'triangle', 0.11],
}

export const createSfx = () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let ctx: any = null
  let master: any = null
  let muted = true
  const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)
  const pluck = (freq: number, at: number, type: string) => {
    const o = ctx.createOscillator()
    const v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    v.gain.setValueAtTime(0, at)
    v.gain.linearRampToValueAtTime(0.13, at + 0.008)
    v.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
    o.connect(v).connect(master)
    o.start(at)
    o.stop(at + 0.4)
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
    play(name: string) {
      const tune = TUNES[name]
      if (!ctx || muted || !tune) return
      const [notes, type, gap] = tune
      notes.forEach((n, i) => pluck(midi(n), ctx.currentTime + 0.01 + i * gap, type))
    },
    dispose() {
      if (ctx) ctx.close()
    },
  }
}
