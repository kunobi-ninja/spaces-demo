/*
 * Small sounds made with Web Audio, nothing loaded. Muted at the start: in a classroom, thirty phones beeping
 * at once is a problem, so each student turns sound on. Silent until the first tap (browsers require it).
 */

export type Sfx = 'ok' | 'bad' | 'ping' | 'tick' | 'go' | 'win' | 'lose' | 'hint' | 'pop'

const NOTES: Record<Sfx, [number, number, OscillatorType][]> = {
  ok: [[660, 0.09, 'triangle'], [880, 0.09, 'triangle'], [1320, 0.16, 'triangle']],
  bad: [[220, 0.14, 'sawtooth'], [160, 0.2, 'sawtooth']],
  ping: [[1040, 0.08, 'sine'], [1560, 0.12, 'sine']],
  tick: [[880, 0.05, 'square']],
  go: [[523, 0.1, 'triangle'], [784, 0.22, 'triangle']],
  win: [[523, 0.12, 'triangle'], [659, 0.12, 'triangle'], [784, 0.12, 'triangle'], [1047, 0.36, 'triangle']],
  lose: [[392, 0.2, 'triangle'], [330, 0.2, 'triangle'], [262, 0.4, 'triangle']],
  hint: [[740, 0.08, 'sine'], [988, 0.14, 'sine']],
  pop: [[600, 0.05, 'sine']],
}

export function createSfx() {
  let ctx: AudioContext | null = null
  let muted = true
  return {
    unlock() {
      if (ctx || typeof AudioContext === 'undefined') return
      try {
        ctx = new AudioContext()
      } catch {
        ctx = null
      }
    },
    setMuted(m: boolean) {
      muted = m
    },
    play(name: Sfx) {
      if (!ctx || muted) return
      let t = ctx.currentTime
      for (const [freq, len, type] of NOTES[name]) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = type
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
        osc.connect(gain).connect(ctx.destination)
        osc.start(t)
        osc.stop(t + len + 0.02)
        t += len * 0.85
      }
    },
    dispose() {
      void ctx?.close()
      ctx = null
    },
  }
}
