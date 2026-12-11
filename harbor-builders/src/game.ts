// Harbor Builders' rules, kept apart from the drawing: the maths questions, the storm clock and how
// everyone's coins add up to finished harbor pieces. Pure functions only.

export type Kind = 'add' | 'sub' | 'mul' | 'mix'

export interface Level {
  id: string
  name: string
  kind: Kind
  /** add, sub, mix: the biggest number in a question. mul: the biggest table; the other number runs to 10, or to the biggest table when that is bigger. */
  max: number
  /** Coins a right answer earns. */
  coins: number
}

export interface Piece {
  id: string
  name: string
  /** Coins it takes for each player in the crew. */
  cost: number
  /** The harbor needs it to be safe from the storm. */
  required?: boolean
}

export interface Harbor {
  title: string
  /** Minutes until the storm, unless the host changes it. */
  minutes: number
  /** How many pieces must be finished (the required ones count) before the storm. */
  goal: number
  levels: Level[]
  pieces: Piece[]
}

export type Phase = 'lobby' | 'build' | 'paused' | 'done'

/** Where the game is. Only the host writes it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games in this room: a player's coins and gifts from an older game are ignored. */
  game: number
  phase: Phase
  /** Makes each game's questions different. */
  seed: number
  minutes: number
  /** The data's minutes when `minutes` was set: once the data says otherwise, the lobby takes its new minutes. */
  from?: number
  /** How many players the costs were set for, fixed at the start. */
  crew?: number
  /** While building: when the storm arrives, on the host's clock (ms). */
  endsAt?: number
  /** While paused: what was left (ms). */
  leftMs?: number
  /** When done: whether the harbor was ready in time. */
  won?: boolean
}

export interface Player {
  id: string
  name: string
  level: string
  seat: number
}

/** A player's own answers, in `earn.<id>`: only they write it. */
export interface Earn {
  game: number
  /** The index of their next question. */
  next: number
  coins: number
  right: number
}

/** One gift of coins to a piece. */
export interface Give {
  n: number
  piece: string
  coins: number
  /** When it was given, on the giver's clock: orders gifts that race for the same piece. */
  at: number
}

/** A player's gifts, in `give.<id>`: only they write it, and only add to it. */
export interface Gifts {
  game: number
  list: Give[]
}

export const ROOM = 'harbor-builders-room'
export const MAX_NAME = 18
export const MINUTE = 60_000

export const lobby = (game = 1, minutes = 6, seed = 1, from = minutes): Stage => ({ game, phase: 'lobby', seed, minutes, from })

const clampMinutes = (minutes: number) => Math.max(1, Math.min(30, Math.round(minutes)))

/** The minutes the data asks for, kept between 1 and 30 (6 when the data has none). */
export const dataMinutes = (harbor: Harbor) => (Number(harbor.minutes) > 0 ? clampMinutes(Number(harbor.minutes)) : 6)

/**
 * The stage as it stands with the data as it is now. In the lobby, a change to the data's minutes
 * replaces the minutes the stage carried (the host's own choice, or the last game's); a game that has
 * started keeps the minutes it started with.
 */
export const settle = (stage: Stage, harbor: Harbor): Stage => {
  const minutes = dataMinutes(harbor)
  return stage.phase === 'lobby' && stage.from !== minutes ? { ...stage, minutes, from: minutes } : stage
}

export const clean = (name: unknown) => String(name ?? '').trim().slice(0, MAX_NAME)

/** Players from the room's `player.<id>` entries, in the order they joined. */
export function playersIn(state: Record<string, unknown>, levels: Level[]): Player[] {
  return Object.entries(state)
    .flatMap(([key, value]) => {
      const entry = value as { name?: unknown; level?: unknown; joined?: unknown } | null
      if (!key.startsWith('player.') || !entry || !clean(entry.name)) return []
      const level = levels.some((l) => l.id === entry.level) ? String(entry.level) : levels[0]?.id ?? ''
      return [{ id: key.slice(7), name: clean(entry.name), level, joined: Number(entry.joined) || 0 }]
    })
    .sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))
    .map((p, seat) => ({ id: p.id, name: p.name, level: p.level, seat }))
}

/* ---------- Questions ---------- */

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A small seeded random generator (mulberry32): the same seed always gives the same numbers. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Question {
  text: string
  answer: number
  options: number[]
}

/** Question `index` for one player: the same on every device, different for each player, level and game. */
export function question(seed: number, player: string, index: number, level: Level): Question {
  const rnd = random(hash(`${seed}:${player}:${level.id}:${index}`))
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1))
  const max = Math.max(level.kind === 'mul' ? 2 : 4, Math.floor(level.max))
  const kind = level.kind === 'mix' ? (rnd() < 0.5 ? 'add' : 'sub') : level.kind
  let text: string
  let answer: number
  if (kind === 'mul') {
    const a = int(2, max)
    // The other factor runs to 10, or to the biggest table when that is bigger: tables up to 12 ask 12 × 12 too.
    const b = int(1, Math.max(10, max))
    ;[text, answer] = [rnd() < 0.5 ? `${a} × ${b}` : `${b} × ${a}`, a * b]
  } else if (kind === 'sub') {
    const a = int(2, max)
    const b = int(1, a - 1)
    ;[text, answer] = [`${a} − ${b}`, a - b]
  } else {
    const a = int(1, max - 1)
    const b = int(1, max - a)
    ;[text, answer] = [`${a} + ${b}`, a + b]
  }
  // Three near misses, never below zero, never the answer twice.
  const spread = Math.max(3, Math.round(answer * 0.2))
  const options = new Set([answer])
  while (options.size < 4) {
    const off = int(1, spread) * (rnd() < 0.5 ? -1 : 1)
    const wrong = answer + off
    if (wrong >= 0) options.add(wrong)
    else options.add(answer + options.size + spread)
  }
  const list = [...options]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return { text, answer, options: list }
}

/* ---------- Coins and pieces ---------- */

export const costOf = (piece: Piece, crew: number) => Math.max(1, Math.round(piece.cost * Math.max(1, crew)))

export interface Folded {
  /** Coins in each piece, capped at its cost. */
  have: Record<string, number>
  cost: Record<string, number>
  done: string[]
  /** Coins each player earned, gave (and was accepted) and still holds. */
  earned: Record<string, number>
  given: Record<string, number>
  balance: Record<string, number>
  right: Record<string, number>
  /** Each player's next question index. */
  next: Record<string, number>
  /** How many gifts each player has written, so their next one gets a fresh number. */
  gifts: Record<string, number>
}

const of = <T,>(state: Record<string, unknown>, key: string, game: number) => {
  const v = state[key] as (T & { game?: number }) | undefined
  return v && typeof v === 'object' && v.game === game ? v : undefined
}

/**
 * Everyone's coins, folded the same way on every device. Gifts are taken in time order; a gift
 * counts only up to what its piece still needs and what its giver still holds, so two players
 * finishing the same piece at once never pay twice: the extra stays in their pocket.
 */
export function fold(harbor: Harbor, stage: Stage, state: Record<string, unknown>, players: Player[]): Folded {
  const crew = stage.crew ?? Math.max(1, players.length)
  const f: Folded = { have: {}, cost: {}, done: [], earned: {}, given: {}, balance: {}, right: {}, next: {}, gifts: {} }
  for (const p of harbor.pieces) {
    f.have[p.id] = 0
    f.cost[p.id] = costOf(p, crew)
  }
  const all: (Give & { by: string })[] = []
  for (const p of players) {
    const earn = of<Earn>(state, `earn.${p.id}`, stage.game)
    f.earned[p.id] = Math.max(0, Number(earn?.coins) || 0)
    f.right[p.id] = Math.max(0, Number(earn?.right) || 0)
    f.next[p.id] = Math.max(0, Number(earn?.next) || 0)
    f.given[p.id] = 0
    const gifts = of<Gifts>(state, `give.${p.id}`, stage.game)
    const list = Array.isArray(gifts?.list) ? gifts.list : []
    f.gifts[p.id] = list.reduce((m, g) => Math.max(m, (Number(g?.n) || 0) + 1), 0)
    for (const g of list) if (g && f.cost[g.piece] !== undefined && g.coins > 0) all.push({ ...g, by: p.id })
  }
  all.sort((a, b) => a.at - b.at || a.by.localeCompare(b.by) || a.n - b.n)
  for (const g of all) {
    const need = f.cost[g.piece] - f.have[g.piece]
    const holds = f.earned[g.by] - f.given[g.by]
    const take = Math.max(0, Math.min(Math.floor(g.coins), need, holds))
    f.have[g.piece] += take
    f.given[g.by] += take
  }
  for (const p of players) f.balance[p.id] = f.earned[p.id] - f.given[p.id]
  f.done = harbor.pieces.filter((p) => f.have[p.id] >= f.cost[p.id]).map((p) => p.id)
  return f
}

/** Safe from the storm: every required piece finished, and enough pieces in all. */
export function ready(harbor: Harbor, done: string[]) {
  const required = harbor.pieces.filter((p) => p.required).every((p) => done.includes(p.id))
  return required && done.length >= goalOf(harbor)
}

export const goalOf = (harbor: Harbor) =>
  Math.min(harbor.pieces.length, Math.max(harbor.goal, harbor.pieces.filter((p) => p.required).length))

/** Milliseconds until the storm, on this device's clock. */
export function left(stage: Stage, now: number) {
  if (stage.phase === 'build') return Math.max(0, (stage.endsAt ?? now) - now)
  if (stage.phase === 'paused') return Math.max(0, stage.leftMs ?? 0)
  if (stage.phase === 'lobby') return stage.minutes * MINUTE
  return 0
}

export const start = (stage: Stage, crew: number, now: number): Stage => ({
  game: stage.game,
  phase: 'build',
  seed: stage.seed,
  minutes: stage.minutes,
  from: stage.from,
  crew: Math.max(1, crew),
  endsAt: now + stage.minutes * MINUTE,
})

export const pause = (stage: Stage, now: number): Stage =>
  stage.phase === 'build' ? { ...stage, phase: 'paused', leftMs: left(stage, now), endsAt: undefined } : stage

export const resume = (stage: Stage, now: number): Stage =>
  stage.phase === 'paused' ? { ...stage, phase: 'build', endsAt: now + (stage.leftMs ?? 0), leftMs: undefined } : stage

export const addMinute = (stage: Stage): Stage =>
  stage.phase === 'build'
    ? { ...stage, endsAt: (stage.endsAt ?? 0) + MINUTE }
    : stage.phase === 'paused'
      ? { ...stage, leftMs: (stage.leftMs ?? 0) + MINUTE }
      : { ...stage, minutes: Math.min(30, stage.minutes + 1) }

export const setMinutes = (stage: Stage, minutes: number): Stage => ({ ...stage, minutes: clampMinutes(minutes) })

export const finish = (stage: Stage, won: boolean): Stage => ({ ...stage, phase: 'done', won, endsAt: undefined, leftMs: undefined })

/** The next game's lobby: it keeps this game's minutes until the data's minutes change. */
export const again = (stage: Stage, seed: number): Stage => lobby(stage.game + 1, stage.minutes, seed, stage.from)
