// Every sound is made live with Web Audio, no recorded files. Sound starts off; the page turns it
// on only when someone asks for it.

export type Cue = 'join' | 'go' | 'right' | 'wrong' | 'win'

const NOTES: Record<Cue, [number, number, string][]> = {
  join: [[72, 0, 'triangle'], [79, 0.08, 'triangle']],
  go: [[67, 0, 'square'], [72, 0.1, 'square'], [79, 0.2, 'square']],
  right: [[76, 0, 'triangle'], [83, 0.07, 'triangle']],
  wrong: [[50, 0, 'sawtooth'], [46, 0.12, 'sawtooth']],
  win: [[72, 0, 'triangle'], [76, 0.12, 'triangle'], [79, 0.24, 'triangle'], [84, 0.36, 'triangle'], [88, 0.5, 'triangle']],
}

export const createSfx = () => {
  let ctx: AudioContext | null = null
  let muted = true
  const unlock = () => {
    const Ctor = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext
    if (!ctx && Ctor) ctx = new Ctor()
    void ctx?.resume()
  }
  const play = (cue: Cue) => {
    if (muted || !ctx) return
    const t0 = ctx.currentTime + 0.01
    for (const [note, at, type] of NOTES[cue]) {
      const o = ctx.createOscillator()
      const v = ctx.createGain()
      o.type = type as OscillatorType
      o.frequency.value = 440 * Math.pow(2, (note - 69) / 12)
      v.gain.setValueAtTime(0, t0 + at)
      v.gain.linearRampToValueAtTime(type === 'triangle' ? 0.22 : 0.08, t0 + at + 0.01)
      v.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.25)
      o.connect(v).connect(ctx.destination)
      o.start(t0 + at)
      o.stop(t0 + at + 0.3)
    }
  }
  return {
    unlock,
    play,
    setMuted: (m: boolean) => (muted = m),
    dispose: () => void ctx?.close(),
  }
}
