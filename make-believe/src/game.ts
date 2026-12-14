// The game's rules, kept apart from the drawing: where the game goes next, which answers are shown
// and how points are scored. Nothing here reads the room; the page passes in what it needs.

/** One round: a real word or custom, the start of a sentence to finish, and the true ending. */
export interface Round {
  /** Keys its translations (locales/<lang>.json) and seeds its shuffle. */
  id: string
  /** `word` or `custom`: picks the label on the card. */
  kind: string
  /** The word or name itself, shown large. */
  term: string
  /** The start of the sentence everyone finishes: "A gongoozler is…". */
  prompt: string
  /** The true ending. */
  answer: string
  /** A line about it, shown with the truth. */
  note?: string
  /** Made-up endings the bots write when someone plays against them. */
  fakes?: string[]
}

export interface Deck {
  title: string
  /** Points for picking the truth, and for each player your fake fooled. */
  points?: { truth?: number; fooled?: number }
  rounds: Round[]
}

/** Someone playing: their actor id in the room, the name they gave and the order they joined. */
export interface Player {
  id: string
  name: string
  seat: number
}

/**
 * One answer on the big screen. Two players who wrote the same fake share one answer. The truth carries
 * no text: each window shows it from its own copy of the round, so everyone reads it in their language.
 */
export interface Option {
  id: string
  /** The fake as its player wrote it; empty for the truth. */
  text: string
  /** Who wrote it; empty for the truth. */
  by: string[]
  truth?: boolean
}

/** What a player writes in their own `fake.<id>` or `pick.<id>` key: tagged with the round it is for. */
export interface Entry {
  round: string
  text?: string
  option?: string
}

export type Phase = 'lobby' | 'write' | 'vote' | 'reveal' | 'board' | 'final'
export type Points = Record<string, number>

/** Where the game is. Only the host moves it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games played in this room, so an old game's fakes never count in a new one. */
  game: number
  phase: Phase
  round: number
  /** The answers of this round, shuffled, fixed when voting starts. */
  options?: Option[]
  /** Each player's pick (option id), fixed at the reveal. */
  picks?: Record<string, string>
  /** Which revealed answer the big screen is showing. */
  step?: number
  gained?: Points
  points?: Points
  before?: Points
}

export const ROOM = 'make-believe-room'
export const MAX_NAME = 20
export const MAX_FAKE = 90

export const lobby = (game = 1): Stage => ({ game, phase: 'lobby', round: 0 })
export const current = (deck: Deck, s: Stage) => deck.rounds[s.round] ?? deck.rounds[0]
export const tag = (s: Stage) => `${s.game}.${s.round}`
export const truthPoints = (deck: Deck) => deck.points?.truth ?? 1000
export const fooledPoints = (deck: Deck) => deck.points?.fooled ?? 500

export const clean = (text: unknown, max = MAX_NAME) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/**
 * How two answers compare: case, spacing, a leading article (English "a", "an", "the" or Spanish
 * "el", "la", "los", "las", "un", "una", "unos", "unas") and end punctuation do not count.
 */
export const norm = (text: string) =>
  clean(text, 400)
    .toLowerCase()
    .replace(/^(a|an|the|el|la|los|las|un|una|unos|unas)\s+/, '')
    .replace(/[\s.!?…,;:]+$/, '')

/** Why a fake cannot be sent: `empty`, `truth` (it is the real answer), or '' when it is fine. */
export const checkFake = (text: string, truth: string) => {
  if (!norm(text)) return 'empty'
  if (norm(text) === norm(truth)) return 'truth'
  return ''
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

/** A player's entry in `fake.<id>` or `pick.<id>`, only when it is for this round. */
export const entryFor = (state: Record<string, unknown>, s: Stage, kind: 'fake' | 'pick', id: string) => {
  const e = state[`${kind}.${id}`] as Entry | undefined
  return e && e.round === tag(s) ? e : undefined
}

/** A number from a text, the same everywhere: seeds the round's shuffle. */
const hash = (text: string) => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Shuffles `list` the same way for the same seed (mulberry32 driving Fisher–Yates). */
export const shuffle = <T>(list: T[], seed: string): T[] => {
  let a = hash(seed)
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The round's answers: the truth and every player's fake, shuffled the same way for the same round
 * and fakes. Fakes that match the truth are dropped; identical fakes become one answer with two authors.
 */
export const gather = (deck: Deck, s: Stage, players: Player[], fakeOf: (id: string) => string | undefined): Option[] => {
  const r = current(deck, s)
  const merged = new Map<string, Omit<Option, 'id'>>()
  for (const p of players) {
    const text = clean(fakeOf(p.id), MAX_FAKE)
    if (checkFake(text, r.answer)) continue
    const key = norm(text)
    const known = merged.get(key)
    if (known) known.by.push(p.id)
    else merged.set(key, { text, by: [p.id] })
  }
  const sorted = [...merged.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, o]) => o)
  const all = [{ text: '', by: [], truth: true }, ...sorted]
  return shuffle(all, `${tag(s)}.${r.id}`).map((o, i) => ({ ...o, id: `o${i}` }))
}

/** What an answer says in this window: the truth from this window's round, a fake as written. */
export const optionText = (deck: Deck, s: Stage, o: Option) => (o.truth ? current(deck, s).answer : o.text)

/** Whether `id` may pick `o`: never their own fake. */
export const canPick = (o: Option, id: string) => !o.by.includes(id)

/** Players who picked option `optionId`, in join order. */
export const pickers = (s: Stage, players: Player[], optionId: string) => players.filter((p) => s.picks?.[p.id] === optionId)

/** The stage once the host reveals: picks fixed, points given for the truth and for every player fooled. */
export const revealed = (deck: Deck, s: Stage, players: Player[], pickOf: (id: string) => string | undefined): Stage => {
  const options = s.options ?? []
  const byId = new Map(options.map((o) => [o.id, o]))
  const picks: Record<string, string> = {}
  const gained: Points = {}
  const add = (id: string, n: number) => (gained[id] = (gained[id] ?? 0) + n)
  for (const p of players) {
    const o = byId.get(pickOf(p.id) ?? '')
    if (!o || !canPick(o, p.id)) continue
    picks[p.id] = o.id
    if (o.truth) add(p.id, truthPoints(deck))
    else for (const author of o.by) add(author, fooledPoints(deck))
  }
  const points = { ...(s.points ?? {}) }
  for (const [id, n] of Object.entries(gained)) points[id] = (points[id] ?? 0) + n
  return { ...s, phase: 'reveal', picks, gained, points, before: s.points ?? {}, step: 0 }
}

/** The order the answers are revealed in: fakes from least to most convincing, the truth last. */
export const revealOrder = (s: Stage, players: Player[]) => {
  const options = s.options ?? []
  const fooled = (o: Option) => pickers(s, players, o.id).length
  const fakes = options.filter((o) => !o.truth).sort((a, b) => fooled(a) - fooled(b) || a.id.localeCompare(b.id))
  return [...fakes, ...options.filter((o) => o.truth)]
}

/** The stage after `s` when the host moves on. Writing moves on through `gather`, voting through `revealed`. */
export const next = (deck: Deck, s: Stage, players: Player[]): Stage => {
  const fresh = { game: s.game, round: s.round }
  if (s.phase === 'lobby') return { ...fresh, phase: 'write', round: 0, points: {}, before: {} }
  if (s.phase === 'reveal') {
    const step = (s.step ?? 0) + 1
    return step < revealOrder(s, players).length ? { ...s, step } : { ...s, phase: 'board' }
  }
  if (s.phase === 'board') {
    if (s.round + 1 < deck.rounds.length) return { ...fresh, phase: 'write', round: s.round + 1, points: s.points, before: s.points }
    return { ...s, phase: 'final' }
  }
  if (s.phase === 'final') return lobby(s.game + 1)
  return s
}

/** Players from first to last: most points, then join order. */
export const ranking = (players: Player[], points: Points = {}) => [...players].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0) || a.seat - b.seat)
