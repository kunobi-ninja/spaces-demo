// The game's rules, kept apart from the drawing: where the game goes next and how close a guess is.

/** One number question: the range the slider covers, its step and the true value. */
export interface Question {
  /** Keys its translations (locales/<lang>.json), so they stay with it when questions move. */
  id: string
  q: string
  /** The unit shown after every number ("steps", "litres"). */
  unit: string
  min: number
  max: number
  /** What one press of − or + changes, and what the slider snaps to. */
  step: number
  answer: number
  /** How far off still earns full points, as a share of the answer (0.1 = within 10%). */
  tolerance?: number
  fact?: string
  seconds?: number
}

export interface Quiz {
  title: string
  /** Seconds to guess, unless a question sets its own. */
  seconds?: number
  /** What a guess inside the tolerance is worth. */
  points?: number
  /** Extra points for whoever was closest. */
  closestBonus?: number
  /** Full points within this share of the answer, unless a question sets its own. */
  tolerance?: number
  /** A guess this many times too high (or too low) scores nothing. */
  zeroAt?: number
  questions: Question[]
}

export interface Player {
  id: string
  name: string
  /** Join order, which picks their colour. */
  seat: number
}

export type Phase = 'lobby' | 'question' | 'reveal' | 'board' | 'final'
export type Points = Record<string, number>

/** How the room guessed, worked out by the host when it reveals the question. */
export interface Crowd {
  average: number
  median: number
  /** Who was closest (several on a tie). */
  closest: string[]
  /** The median was closer than every single player. */
  beatEveryone: boolean
}

/** Where the game is. Only the host moves it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games played in this room, so each one's guesses have keys of their own. */
  game: number
  phase: Phase
  question: number
  gained?: Points
  points?: Points
  before?: Points
  crowd?: Crowd | null
}

export const ROOM = 'close-enough-room'
export const MAX_NAME = 20

export const lobby = (game = 1): Stage => ({ game, phase: 'lobby', question: 0 })
export const current = (quiz: Quiz, s: Stage) => quiz.questions[s.question] ?? quiz.questions[0]
export const secondsFor = (quiz: Quiz, q: Question) => q.seconds ?? quiz.seconds ?? 30
export const guessKey = (s: Stage, id: string) => `guess.${s.game}.${s.question}.${id}`
export const clean = (name: unknown) => String(name ?? '').trim().slice(0, MAX_NAME)

/** A value snapped to the question's step and kept inside its range. */
export const snap = (q: Question, v: number) => {
  if (!Number.isFinite(v)) return q.min
  const stepped = q.min + Math.round((v - q.min) / q.step) * q.step
  return Math.min(q.max, Math.max(q.min, Number(stepped.toFixed(6))))
}

/** Where a value sits along the question's range, 0 to 1. */
export const along = (q: Question, v: number) => Math.min(1, Math.max(0, (v - q.min) / (q.max - q.min || 1)))

/** How far a guess is from the answer, by ratio: half and double are equally far. */
export const distance = (guess: number, answer: number) => {
  if (guess === answer) return 0
  if (guess <= 0 || answer <= 0) return Infinity
  return Math.abs(Math.log(guess / answer))
}

/**
 * What a guess is worth: full points when it is within the tolerance of the answer either way (0.1 gives
 * 90 to 110 for an answer of 100), then falling off by ratio to nothing at `zeroAt` times too high or too low.
 */
export const pointsFor = (quiz: Quiz, q: Question, guess: number) => {
  const full = quiz.points ?? 1000
  const tolerance = Math.max(0, q.tolerance ?? quiz.tolerance ?? 0.1)
  // A tiny margin so a guess exactly on the edge still counts after floating-point rounding.
  if (Math.abs(guess - q.answer) <= tolerance * Math.abs(q.answer) * (1 + 1e-9)) return full
  const d = distance(guess, q.answer)
  const zero = Math.log(Math.max(1.5, quiz.zeroAt ?? 3))
  if (d >= zero) return 0
  // The fall-off starts where full points end on that side, so the score never jumps there.
  const edge = guess > q.answer ? Math.log(1 + tolerance) : -Math.log(1 - Math.min(tolerance, 0.99))
  return Math.round(full * Math.min(1, 1 - (d - edge) / (zero - edge)))
}

export const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Players from the room's `player.<id>` entries, in join order, without those the host removed. */
export const playersIn = (state: Record<string, unknown>): Player[] => {
  const banned = new Set(Array.isArray(state.banned) ? (state.banned as string[]) : [])
  return Object.entries(state)
    .flatMap(([key, value]) => {
      const entry = value as { name?: unknown; joined?: unknown } | null
      const id = key.slice(7)
      if (!key.startsWith('player.') || !entry || !clean(entry.name) || banned.has(id)) return []
      return [{ id, name: clean(entry.name), joined: Number(entry.joined) || 0 }]
    })
    .sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))
    .map((p, seat) => ({ id: p.id, name: p.name, seat }))
}

/**
 * The stage once the host reveals the question: points for closeness by ratio (half and double cost the
 * same), plus a bonus for whoever is closest on the line.
 */
export const revealed = (quiz: Quiz, s: Stage, players: Player[], guessOf: (id: string) => number | undefined): Stage => {
  const q = current(quiz, s)
  const points = { ...(s.points ?? {}) }
  const gained: Points = {}
  const guesses = players.flatMap((p) => {
    const g = guessOf(p.id)
    return typeof g === 'number' && Number.isFinite(g) ? [{ id: p.id, g: snap(q, g) }] : []
  })
  let crowd: Crowd | null = null
  if (guesses.length) {
    // Closest as everyone sees it on the line: the smallest gap, in the question's unit.
    const gap = (v: number) => Math.abs(v - q.answer)
    const best = Math.min(...guesses.map((x) => gap(x.g)))
    const closest = guesses.filter((x) => gap(x.g) === best).map((x) => x.id)
    const mid = median(guesses.map((x) => x.g))
    const average = guesses.reduce((a, x) => a + x.g, 0) / guesses.length
    crowd = { average, median: mid, closest, beatEveryone: guesses.length > 2 && gap(mid) < best }
    for (const { id, g } of guesses) {
      gained[id] = pointsFor(quiz, q, g) + (closest.includes(id) ? quiz.closestBonus ?? 250 : 0)
      points[id] = (points[id] ?? 0) + gained[id]
    }
  }
  return { ...s, phase: 'reveal', gained, points, before: s.points ?? {}, crowd }
}

/** The stage after `s` when the host moves on (a question moves on through `revealed`). */
export const next = (quiz: Quiz, s: Stage): Stage => {
  if (s.phase === 'lobby') return { game: s.game, phase: 'question', question: 0, points: {}, before: {} }
  if (s.phase === 'reveal') return { ...s, phase: 'board' }
  if (s.phase === 'board') {
    if (s.question + 1 < quiz.questions.length) return { ...s, phase: 'question', question: s.question + 1, gained: {}, crowd: null }
    return { ...s, phase: 'final' }
  }
  if (s.phase === 'final') return lobby(s.game + 1)
  return s
}

export const ranking = (players: Player[], points: Points) => [...players].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0) || a.seat - b.seat)

/**
 * Rows for markers along a line so close ones do not cover each other: each position (0 to 1) gets
 * the lowest row whose last marker is at least `gap` to its left.
 */
export const lanes = (xs: number[], gap: number): number[] => {
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x || a.i - b.i)
  const last: number[] = []
  const out: number[] = new Array(xs.length).fill(0)
  for (const { x, i } of order) {
    let lane = last.findIndex((l) => x - l >= gap)
    if (lane < 0) lane = last.length
    last[lane] = x
    out[i] = lane
  }
  return out
}
