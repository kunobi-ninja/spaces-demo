// Relay Team's rules, kept apart from the drawing: teams, who holds which card, and how a team's run
// goes from the taps in the room. Every window works it out the same way from the same state.

/** One pair: what the team is shown and the card that matches it. */
export interface Pair {
  id: string
  /** A short code shown as is in every language (an element's symbol). */
  symbol?: string
  /** A clue in words, when the pair has no symbol. */
  clue?: string
  /** A small number shown in the corner of the clue tile (an element's atomic number). */
  number?: number
  answer: string
}

export interface DeckSet {
  id: string
  title: string
  /** The question every clue asks. */
  ask: string
  pairs: Pair[]
}

export interface Deck {
  title: string
  /** Right matches in a row a team needs to win. */
  target: number
  sets: DeckSet[]
}

/** Strict: a wrong card sends the team back to zero. Gentle: it costs one step. */
export type Mode = 'strict' | 'gentle'
export type Phase = 'lobby' | 'race' | 'final'

export interface Player {
  id: string
  name: string
  seat: number
}

/** One tap: the card chosen and who chose it. The first tap of a step decides it. */
export interface Tap {
  card: string
  by: string
}

/** Where the game is. Only the host writes it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games in this room, so each one's taps have keys of their own. */
  game: number
  phase: Phase
  set: string
  teamCount: number
  mode: Mode
  /** Changes the draw of the teams in the lobby; the host's Shuffle moves it on. */
  shuffle: number
  /** Each player's team, fixed when the race starts. */
  teams?: Record<string, number>
  /** The team that won, once the host saw it. */
  winner?: number
}

/** A team's run, folded from its taps. */
export interface Run {
  /** The next tap's number: also picks the clue the team sees. */
  step: number
  /** Right matches in a row. */
  streak: number
  best: number
  resets: number
  /** The step of the last wrong card, to flash it. */
  lastMiss: number
  done: boolean
}

export const ROOM = 'relay-team-room'
export const MAX_NAME = 20
export const MAX_TEAMS = 4

export const lobby = (game = 1, from?: Partial<Stage>): Stage => ({
  game,
  phase: 'lobby',
  set: from?.set ?? '',
  teamCount: from?.teamCount ?? 2,
  mode: from?.mode ?? 'strict',
  shuffle: from?.shuffle ?? 0,
})

export const clean = (name: unknown) => String(name ?? '').trim().slice(0, MAX_NAME)

/** The room key of a team's tap number `step`: set once, so only the first teammate's tap counts. */
export const tapKey = (s: Stage, team: number, step: number) => `tap.${s.game}.${team}.${step}`

/* ---------- Seeded randomness: every window draws the same ---------- */

export const hash = (text: string) => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const rng = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const shuffled = <T>(items: T[], seed: number): T[] => {
  const out = [...items]
  const r = rng(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ---------- Players and teams ---------- */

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

/** Balanced teams: the players drawn in a seeded order, then dealt round the teams like cards. */
export const drawTeams = (players: Player[], count: number, seed: number): Record<string, number> => {
  const teams: Record<string, number> = {}
  shuffled(players, hash(`teams|${seed}`)).forEach((p, i) => (teams[p.id] = i % count))
  return teams
}

/** Puts players the race has not met yet in the smallest team (the lowest one on a tie). */
export const withLateJoiners = (teams: Record<string, number>, players: Player[], count: number) => {
  const out = { ...teams }
  for (const p of players) {
    if (out[p.id] !== undefined) continue
    const sizes = Array.from({ length: count }, (_, t) => players.filter((q) => out[q.id] === t).length)
    out[p.id] = sizes.indexOf(Math.min(...sizes))
  }
  return out
}

export const membersOf = (players: Player[], teams: Record<string, number>, team: number) => players.filter((p) => teams[p.id] === team)

/* ---------- The deck ---------- */

export const setOf = (deck: Deck, s: Stage) => deck.sets.find((d) => d.id === s.set) ?? deck.sets[0]

/** The clue a team sees at `step`: every team walks the same shuffled deck, round and round. */
export const pairAt = (set: DeckSet, s: Stage, step: number) => {
  const order = shuffled(set.pairs, hash(`deck|${s.game}|${set.id}`))
  return order[step % order.length]
}

/**
 * The cards each teammate holds for one clue. Exactly one teammate holds the right card, and no hand
 * holds a card twice, whatever the team's size. Hands are 2 to 4 cards (fewer only when the set has
 * fewer wrong answers than that): a big team gets smaller hands. Wrong cards go round the team in turn,
 * so teammates hold different ones while the team's hands fit in the set (with 16 pairs, a team of up to
 * 8); in a bigger team some wrong cards are in two teammates' hands, each card as often as the others.
 */
export const deal = (set: DeckSet, s: Stage, team: number, step: number, members: string[]): Record<string, Pair[]> => {
  const hands: Record<string, Pair[]> = {}
  if (members.length === 0) return hands
  const right = pairAt(set, s, step)
  const seed = hash(`deal|${s.game}|${set.id}|${team}|${step}`)
  const wrong = shuffled(
    set.pairs.filter((p) => p.id !== right.id),
    seed,
  )
  const size = Math.min(Math.max(2, Math.min(4, Math.floor(set.pairs.length / members.length))), Math.max(1, wrong.length))
  const r = rng(seed ^ 0x9e3779b9)
  const holder = Math.floor(r() * members.length)
  const slot = Math.floor(r() * size)
  // A hand takes the next wrong cards round the shuffled list; it never takes more than the list holds,
  // so its own cards are all different.
  let next = 0
  members.forEach((id, m) => {
    const count = m === holder ? size : Math.min(size, wrong.length)
    hands[id] = Array.from({ length: count }, (_, i) => (m === holder && i === slot ? right : wrong[next++ % wrong.length]))
  })
  return hands
}

/* ---------- A team's run ---------- */

/** The run after the taps `tapAt(0)`, `tapAt(1)`, … up to the first step nobody has tapped yet. */
export const runOf = (deck: Deck, s: Stage, tapAt: (step: number) => Tap | undefined): Run => {
  const set = setOf(deck, s)
  const run: Run = { step: 0, streak: 0, best: 0, resets: 0, lastMiss: -1, done: false }
  for (let tap = tapAt(0); tap && !run.done; tap = tapAt(run.step)) {
    if (tap.card === pairAt(set, s, run.step).id) {
      run.streak += 1
      run.best = Math.max(run.best, run.streak)
      run.done = run.streak >= deck.target
    } else {
      run.streak = s.mode === 'gentle' ? Math.max(0, run.streak - 1) : 0
      run.resets += 1
      run.lastMiss = run.step
    }
    run.step += 1
  }
  return run
}

/** The winning team among finished runs: the one that needed fewest taps, then the lowest number. */
export const winnerOf = (runs: Run[]) => {
  const done = runs.map((r, team) => ({ r, team })).filter((x) => x.r.done)
  if (done.length === 0) return undefined
  return done.sort((a, b) => a.r.step - b.r.step || a.team - b.team)[0].team
}

/** Teams from first to last: winner first, then longest streak, best streak, fewest resets. */
export const ranking = (runs: Run[], winner?: number) =>
  runs
    .map((r, team) => ({ r, team }))
    .sort((a, b) => Number(b.team === winner) - Number(a.team === winner) || b.r.streak - a.r.streak || b.r.best - a.r.best || a.r.resets - b.r.resets || a.team - b.team)
    .map((x) => x.team)
