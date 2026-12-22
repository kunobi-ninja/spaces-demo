// The quiz's rules, kept apart from the drawing: where the game goes next and how points are scored.

/** One question: up to four options and the index of the right one. */
export interface Question {
  /** Keys its translations (locales/<lang>.json), so they stay with it when questions move. */
  id?: string
  q: string
  options: string[]
  answer: number
  fact?: string
  seconds?: number
}

export interface Quiz {
  title: string
  /** Seconds to answer, unless a question sets its own. */
  seconds?: number
  /** The most a right answer is worth. */
  points?: number
  /** Extra points for each right answer in a row after the first. */
  streakBonus?: number
  /** The page's share link, for the join QR code. Kunobi writes it when the page gets a link. */
  link?: string
  questions: Question[]
}

/** Speed: a quicker right answer is worth more. Accuracy: every right answer is worth the same. */
export type Scoring = 'speed' | 'accuracy'

/** Someone playing: their actor id in the room and the name they gave. */
export interface Player {
  id: string
  name: string
  /** Join order, which picks their colour. */
  seat: number
}

/** One answer: the option chosen and how many seconds it took, as the player's device measured it. */
export interface Answer {
  option: number
  at: number
}

export type Phase = 'lobby' | 'question' | 'reveal' | 'board' | 'final'

/** A number per player id. */
export type Points = Record<string, number>

/** Where the game is. Only the host moves it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games played in this room, so each one's answers have keys of their own. */
  game: number
  phase: Phase
  /** The current question's index. */
  question: number
  scoring: Scoring
  /** Points each player won on the question just revealed. */
  gained?: Points
  /** Everyone's points in this game. */
  points?: Points
  /** Everyone's points before the question just revealed, to show who moved up. */
  before?: Points
  /** Right answers in a row, per player. */
  streak?: Points
  /** Seconds spent on right answers, per player: breaks ties. */
  time?: Points
  /** How many players chose each option of the question just revealed. */
  counts?: number[]
}

export const ROOM = 'live-quiz-room'
/** Seconds the question shows on its own before the options open. */
export const READ_SECONDS = 3
export const MAX_NAME = 20

export const lobby = (game = 1, scoring: Scoring = 'speed'): Stage => ({ game, phase: 'lobby', question: 0, scoring })

export const current = (quiz: Quiz, s: Stage) => quiz.questions[s.question] ?? quiz.questions[0]

export const secondsFor = (quiz: Quiz, q: Question) => q.seconds ?? quiz.seconds ?? 20

export const maxPoints = (quiz: Quiz) => quiz.points ?? 1000

/** The room key of one player's answer: set once, then fixed. */
export const answerKey = (s: Stage, id: string) => `answer.${s.game}.${s.question}.${id}`

export const clean = (name: unknown) => String(name ?? '').trim().slice(0, MAX_NAME)

/** Players from the room's `player.<id>` entries, in the order they joined, without those the host removed. */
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

/** What a right answer given after `seconds` is worth: full points at once, half at the buzzer. */
export const pointsFor = (quiz: Quiz, scoring: Scoring, seconds: number, limit: number) => {
  const full = maxPoints(quiz)
  if (scoring === 'accuracy') return full
  const k = Math.min(1, Math.max(0, seconds / limit))
  return Math.round(full * (1 - k / 2))
}

/** The bonus for a streak of `n` right answers in a row: nothing for the first, capped at five steps. */
export const streakBonusFor = (quiz: Quiz, n: number) => Math.min(Math.max(0, n - 1), 5) * (quiz.streakBonus ?? 100)

/**
 * The stage once the host reveals the question. `secondsOf` is how long each answer took: the host
 * measures it on its own clock, so nobody's phone decides their speed.
 */
export const revealed = (
  quiz: Quiz,
  s: Stage,
  players: Player[],
  answerOf: (id: string) => Answer | undefined,
  secondsOf: (id: string) => number,
): Stage => {
  const q = current(quiz, s)
  const limit = secondsFor(quiz, q)
  const points = { ...(s.points ?? {}) }
  const streak = { ...(s.streak ?? {}) }
  const time = { ...(s.time ?? {}) }
  const gained: Points = {}
  const counts = q.options.map(() => 0)
  for (const p of players) {
    const a = answerOf(p.id)
    if (a && typeof a.option === 'number' && a.option >= 0 && a.option < counts.length) counts[a.option] += 1
    if (!a || a.option !== q.answer) {
      streak[p.id] = 0
      continue
    }
    const seconds = Math.min(limit, Math.max(0, secondsOf(p.id)))
    streak[p.id] = (streak[p.id] ?? 0) + 1
    gained[p.id] = pointsFor(quiz, s.scoring, seconds, limit) + streakBonusFor(quiz, streak[p.id])
    points[p.id] = (points[p.id] ?? 0) + gained[p.id]
    time[p.id] = Math.round(((time[p.id] ?? 0) + seconds) * 10) / 10
  }
  return { ...s, phase: 'reveal', gained, points, before: s.points ?? {}, streak, time, counts }
}

/** The stage after `s` when the host moves on (a question moves on through `revealed`). */
export const next = (quiz: Quiz, s: Stage): Stage => {
  if (s.phase === 'lobby') return { game: s.game, scoring: s.scoring, phase: 'question', question: 0, points: {}, streak: {}, time: {}, before: {} }
  if (s.phase === 'reveal') return { ...s, phase: 'board' }
  if (s.phase === 'board') {
    if (s.question + 1 < quiz.questions.length) return { ...s, phase: 'question', question: s.question + 1, gained: {}, counts: undefined }
    return { ...s, phase: 'final' }
  }
  if (s.phase === 'final') return lobby(s.game + 1, s.scoring)
  return s
}

/** Players from first to last: most points, then least time on right answers, then join order. */
export const ranking = (players: Player[], points: Points, time: Points = {}) =>
  [...players].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0) || (time[a.id] ?? 0) - (time[b.id] ?? 0) || a.seat - b.seat)
