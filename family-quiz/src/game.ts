// The quiz's rules, kept apart from the drawing: what the next step is and how points are scored.

/** A trivia question has options and one right answer; a "who" question is voted on the family's names. */
export interface Question {
  /** Keys its translations (locales/<lang>.json), so they stay with it when questions move. */
  id?: string
  q: string
  options?: string[]
  answer?: number
  fact?: string
  seconds?: number
}

export interface Round {
  /** Keys its translations, like a question's. */
  id?: string
  kind: 'trivia' | 'who'
  theme: string
  questions: Question[]
}

export interface Quiz {
  title: string
  host?: string
  seconds?: number
  /** Points for a right answer, or for voting with the family. */
  points?: number
  /** Extra points for the quickest right answer. */
  bonus?: number
  /** The names the "who" rounds vote on until the host types the family's own. */
  family: string[]
  rounds: Round[]
}

/** The `family-quiz-hall` store: every Christmas Eve's champion and the family's star. */
export interface Hall {
  christmases: Record<string, { date: string | null; champion: string | null; points: number | null; star: string | null }>
}

/** Someone playing: their actor id in the room and the name they gave. */
export interface Player {
  id: string
  name: string
  /** Join order, which picks their colour. */
  seat: number
}

/** One answer: the option chosen (an index for trivia, a name for "who") and how many seconds it took. */
export interface Answer {
  option: number | string
  at: number
}

export type Phase = 'lobby' | 'round' | 'question' | 'reveal' | 'board' | 'final'

/** Points by player id. */
export type Points = Record<string, number>

/** Where the quiz is. Only the host moves it, in the room's `stage` key. */
export interface Stage {
  /** Counts the quizzes played in this room, so each one's answers have keys of their own. */
  game: number
  phase: Phase
  round: number
  question: number
  /** Points each player won on the question just revealed. */
  gained?: Points
  /** Who gave the quickest right answer. */
  fastest?: string
  /** The names the family voted for most on a "who" question. */
  picked?: string[]
  /** Everyone's points tonight. */
  points?: Points
  /** How often each name was the family's pick on a "who" question tonight. */
  crowns?: Record<string, number>
  /** Everyone's points at the start of the round, to show who moved up. */
  before?: Points
}

export const ROOM = 'family-quiz-table'
export const STORE = 'family-quiz-hall'
/** Most names a "who" question offers. */
export const MAX_FAMILY = 8

export const lobby = (game = 1): Stage => ({ game, phase: 'lobby', round: 0, question: 0 })

export const roundOf = (quiz: Quiz, s: Stage) => quiz.rounds[s.round] ?? quiz.rounds[0]

export const current = (quiz: Quiz, s: Stage) => roundOf(quiz, s).questions[s.question] ?? roundOf(quiz, s).questions[0]

export const secondsFor = (quiz: Quiz, q: Question) => q.seconds ?? quiz.seconds ?? 20

export const questionNumber = (quiz: Quiz, s: Stage) =>
  quiz.rounds.slice(0, s.round).reduce((n, r) => n + r.questions.length, 0) + s.question + 1

export const totalQuestions = (quiz: Quiz) => quiz.rounds.reduce((n, r) => n + r.questions.length, 0)

/** The room key of one player's answer: set once, then fixed. */
export const answerKey = (quiz: Quiz, s: Stage, id: string) => `answer.${s.game}.${questionNumber(quiz, s)}.${id}`

const clean = (name: unknown) => String(name ?? '').trim().slice(0, 20)

/** Players from the room's `player.<id>` entries, in the order they joined. */
export const playersIn = (state: Record<string, unknown>): Player[] =>
  Object.entries(state)
    .flatMap(([key, value]) => {
      const entry = value as { name?: unknown; joined?: unknown } | null
      if (!key.startsWith('player.') || !entry || !clean(entry.name)) return []
      return [{ id: key.slice(7), name: clean(entry.name), joined: Number(entry.joined) || 0 }]
    })
    .sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))
    .map((p, seat) => ({ id: p.id, name: p.name, seat }))

/** The names a "who" question offers: the host's list, else the players', else the quiz's. */
export const familyOf = (quiz: Quiz, typed: unknown, players: Player[]): string[] => {
  const unique = (names: unknown[]) => [...new Set(names.map(clean).filter(Boolean))].slice(0, MAX_FAMILY)
  if (Array.isArray(typed) && unique(typed).length >= 2) return unique(typed)
  if (players.length >= 2) return unique(players.map((p) => p.name))
  return unique(quiz.family)
}

/** The names with the most votes, and every name's votes. */
export const tally = (family: string[], players: Player[], answerOf: (id: string) => Answer | undefined) => {
  const votes: Record<string, number> = Object.fromEntries(family.map((n) => [n, 0]))
  for (const p of players) {
    const a = answerOf(p.id)
    if (a && typeof a.option === 'string' && a.option in votes) votes[a.option] += 1
  }
  const most = Math.max(0, ...Object.values(votes))
  return { votes, picked: most > 0 ? family.filter((n) => votes[n] === most) : [] }
}

/**
 * Trivia: a right answer scores `points`, the quickest right answer `bonus` more.
 * "Who": voting with the family (for a name with the most votes) scores `points`.
 */
export const score = (quiz: Quiz, s: Stage, players: Player[], family: string[], answerOf: (id: string) => Answer | undefined) => {
  const q = current(quiz, s)
  const points = quiz.points ?? 10
  const gained: Points = Object.fromEntries(players.map((p) => [p.id, 0]))
  if (roundOf(quiz, s).kind === 'who') {
    const { picked } = tally(family, players, answerOf)
    for (const p of players) if (picked.includes(String(answerOf(p.id)?.option))) gained[p.id] = points
    return { gained, picked }
  }
  let fastest: Player | undefined
  for (const p of players) {
    const a = answerOf(p.id)
    if (!a || a.option !== q.answer) continue
    gained[p.id] = points
    if (!fastest || a.at < (answerOf(fastest.id)?.at ?? Infinity)) fastest = p
  }
  if (fastest) gained[fastest.id] += quiz.bonus ?? 5
  return { gained, fastest: fastest?.id }
}

/** The stage after `s` when the host moves on. */
export const next = (quiz: Quiz, s: Stage): Stage => {
  const step = { game: s.game, round: s.round, question: s.question, points: s.points ?? {}, crowns: s.crowns ?? {} }
  if (s.phase === 'lobby') return { ...step, phase: 'round', round: 0, question: 0, points: {}, crowns: {}, before: {} }
  if (s.phase === 'round') return { ...step, phase: 'question', before: s.before }
  if (s.phase === 'reveal') {
    if (s.question + 1 < quiz.rounds[s.round].questions.length) return { ...step, phase: 'question', question: s.question + 1, before: s.before }
    return { ...step, phase: s.round + 1 < quiz.rounds.length ? 'board' : 'final', before: s.before }
  }
  if (s.phase === 'board') return { ...step, phase: 'round', round: s.round + 1, question: 0, before: { ...step.points } }
  return lobby(s.game + 1)
}

/** Players from first to last; ties keep the join order. */
export const ranking = (players: Player[], points: Points) =>
  [...players].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0) || a.seat - b.seat)

/** The name crowned most often on "who" questions tonight. */
export const starOf = (crowns: Record<string, number> = {}) =>
  Object.entries(crowns).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0]

/** The stage once the host reveals the question: what each player won, added to tonight's points. */
export const revealed = (quiz: Quiz, s: Stage, players: Player[], family: string[], answerOf: (id: string) => Answer | undefined): Stage => {
  const { gained, fastest, picked } = score(quiz, s, players, family, answerOf)
  const points = { ...(s.points ?? {}) }
  for (const [id, n] of Object.entries(gained)) if (n) points[id] = (points[id] ?? 0) + n
  const crowns = { ...(s.crowns ?? {}) }
  for (const name of picked ?? []) crowns[name] = (crowns[name] ?? 0) + 1
  return { ...s, phase: 'reveal', gained, points, crowns, ...(fastest ? { fastest } : {}), ...(picked ? { picked } : {}) }
}
