// The game's rules, kept apart from the drawing: distances, points and where the game goes next.

/** One round: what to find, and where it really is. */
export interface Round {
  /** Keys its translations (locales/<lang>.json), so they stay with it when rounds move. */
  id: string
  /** What to find: a landmark, a city or a natural wonder. */
  clue: string
  kind: 'landmark' | 'nature' | 'city'
  /** An optional line that narrows it down. */
  hint?: string
  /** Where it is, in words, shown on the reveal. */
  place: string
  fact?: string
  lat: number
  lon: number
  /** The part of the map this round opens on, in place of the game's `view`. */
  view?: View
}

/** A part of the map, as its edges in degrees: west and east longitude, south and north latitude. */
export interface View {
  west: number
  south: number
  east: number
  north: number
}

export interface Game {
  title: string
  /** Seconds to place a pin. */
  seconds?: number
  /** Points for a pin right on the spot. */
  points?: number
  /** Kilometres off at which a pin is worth nothing. */
  zeroAt?: number
  /** The part of the map every round opens on; the whole world when there is none. */
  view?: View
  rounds: Round[]
}

export interface Player {
  id: string
  name: string
  /** Join order, which picks their colour. */
  seat: number
}

/** A locked-in pin. */
export interface Guess {
  lat: number
  lon: number
}

export type Phase = 'lobby' | 'round' | 'reveal' | 'board' | 'final'
export type Points = Record<string, number>

/** Where the game is. Only the host moves it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games played in this room, so each one's guesses have keys of their own. */
  game: number
  phase: Phase
  round: number
  /** Everyone's points in this game. */
  points?: Points
  /** Points before the round just revealed, to show who moved up. */
  before?: Points
  /** Points won on the round just revealed. */
  gained?: Points
  /** Kilometres off on the round just revealed (only those who locked in). */
  km?: Points
  /** Kilometres off over the whole game: breaks ties. */
  totalKm?: Points
  /** Whoever was closest on the round just revealed. */
  closest?: string
  /** When the round began, by the host's clock (milliseconds): every window counts its time from it. */
  startedAt?: number
}

export const ROOM = 'where-in-the-world-room'
export const MAX_NAME = 20
const EARTH_KM = 6371

export const lobby = (game = 1): Stage => ({ game, phase: 'lobby', round: 0 })

export const current = (g: Game, s: Stage) => g.rounds[s.round] ?? g.rounds[0]

export const secondsFor = (g: Game) => g.seconds ?? 60

/** How far a window's clock may run ahead of the host's before the window counts from when it saw the round. */
export const SKEW_SECONDS = 5

/**
 * Seconds gone in the round, counted from the host's `startedAt`, so a reload neither restarts the round
 * nor gives a player the full time again. `firstSeen` is when this window first saw the round, by its own
 * clock: a window whose clock is behind the host's still counts at least from then, and one so far ahead
 * that the round would already be over when it opened counts only from then.
 */
export const elapsedSeconds = (startedAt: number | undefined, firstSeen: number, now: number, limit: number) => {
  const local = Math.max(0, (now - firstSeen) / 1000)
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt)) return local
  if ((firstSeen - startedAt) / 1000 > limit + SKEW_SECONDS) return local
  return Math.max(local, (now - startedAt) / 1000)
}

/** The corners of the part of the map a round opens on (its own view, else the game's), or none for the whole world. */
export const startView = (g: Game, r?: Round) => {
  const v = r?.view ?? g.view
  const ok = !!v && [v.west, v.south, v.east, v.north].every(Number.isFinite) && v.west < v.east && v.south < v.north
  return ok ? [{ lat: v.south, lon: v.west }, { lat: v.north, lon: v.east }] : undefined
}

/** The room key of one player's pin for one round: set once, then fixed. */
export const guessKey = (s: Stage, id: string) => `guess.${s.game}.${s.round}.${id}`

export const clean = (name: unknown) => String(name ?? '').trim().slice(0, MAX_NAME)

export const isGuess = (v: unknown): v is Guess => {
  const g = v as Guess | null
  return !!g && Number.isFinite(g.lat) && Number.isFinite(g.lon) && Math.abs(g.lat) <= 90 && Math.abs(g.lon) <= 180
}

/** Great-circle distance in kilometres (haversine). */
export const distanceKm = (a: Guess, b: Guess) => {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Full points on the spot, easing smoothly (a half cosine) to nothing at `zeroAt` km. */
export const pointsFor = (g: Game, km: number) => {
  const full = g.points ?? 1000
  const zero = g.zeroAt ?? 5000
  if (km >= zero) return 0
  return Math.round((full * (1 + Math.cos((Math.PI * Math.max(0, km)) / zero))) / 2)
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

/** The stage read from the room, or the lobby when there is none yet. */
export const stageIn = (state: Record<string, unknown>): Stage => {
  const s = state.stage as Stage | undefined
  return s && typeof s.phase === 'string' ? s : lobby()
}

/** The locked-in pins of the current round, by player id. */
export const guessesIn = (state: Record<string, unknown>, s: Stage, players: Player[]) => {
  const out: Record<string, Guess> = {}
  for (const p of players) {
    const v = state[guessKey(s, p.id)]
    if (isGuess(v)) out[p.id] = v
  }
  return out
}

/** The stage once the host reveals the round: kilometres off and points for every locked-in pin. */
export const revealed = (g: Game, s: Stage, players: Player[], guesses: Record<string, Guess>): Stage => {
  const r = current(g, s)
  const points = { ...(s.points ?? {}) }
  const totalKm = { ...(s.totalKm ?? {}) }
  const gained: Points = {}
  const km: Points = {}
  let closest: string | undefined
  for (const p of players) {
    const guess = guesses[p.id]
    // No pin counts as the farthest a pin can be, so it never wins a tie-break.
    const off = guess ? Math.round(distanceKm(guess, r)) : 20016
    totalKm[p.id] = (totalKm[p.id] ?? 0) + off
    if (!guess) continue
    km[p.id] = off
    gained[p.id] = pointsFor(g, off)
    points[p.id] = (points[p.id] ?? 0) + gained[p.id]
    if (closest === undefined || off < km[closest]) closest = p.id
  }
  return { ...s, phase: 'reveal', points, before: s.points ?? {}, gained, km, totalKm, closest }
}

/** The stage after `s` when the host moves on (a round moves on through `revealed`); `now` starts a new round's clock. */
export const next = (g: Game, s: Stage, now: number): Stage => {
  if (s.phase === 'lobby') return { game: s.game, phase: 'round', round: 0, points: {}, totalKm: {}, before: {}, startedAt: now }
  if (s.phase === 'reveal') return { ...s, phase: 'board' }
  if (s.phase === 'board') {
    if (s.round + 1 < g.rounds.length) return { ...s, phase: 'round', round: s.round + 1, gained: {}, km: {}, closest: undefined, startedAt: now }
    return { ...s, phase: 'final' }
  }
  if (s.phase === 'final') return lobby(s.game + 1)
  return s
}

/** Players from first to last: most points, then fewest kilometres off in total, then join order. */
export const ranking = (players: Player[], points: Points = {}, totalKm: Points = {}) =>
  [...players].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0) || (totalKm[a.id] ?? 0) - (totalKm[b.id] ?? 0) || a.seat - b.seat)

/** Who locked in on the current round, closest first (the reveal's list). */
export const byDistance = (players: Player[], km: Points = {}) =>
  players.filter((p) => km[p.id] !== undefined).sort((a, b) => km[a.id] - km[b.id] || a.seat - b.seat)
