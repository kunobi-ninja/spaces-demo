// The game's rules, kept apart from the drawing: dealing, where a placed card sits in the shared
// timeline, locking it, and how fairly the room scores.

/** One moment of the story. `date` (YYYY-MM-DD) is the truth the reveal shows. */
export interface Card {
  /** Keys its translations and every placement, so cards can be added, removed or moved. */
  id: string
  date: string
  title: string
  caption: string
  /** A small picture for the card: an emoji. */
  mark?: string
}

export interface Story {
  title: string
  subtitle: string
  /** The heading over the timeline while the room places its cards: "Put their story in order". */
  heading: string
  /** The line under the final score, by how much of the timeline the room got in place. */
  verdicts: { perfect: string; great: string; good: string; low: string }
  /** How many cards each guest gets. Without it every card is dealt round the guests; with it, cards left over sit out the game. */
  perGuest?: number
  cards: Card[]
}

/** Someone playing: their actor id in the room, the name they gave and the order they joined in. */
export interface Player {
  id: string
  name: string
  seat: number
}

export type Phase = 'lobby' | 'place' | 'reveal' | 'final'

/** Where the game is. Only the host writes it, in the room's `stage` key. */
export interface Stage {
  /** Counts the games played in this room, so an old game's placements never count in a new one. */
  game: number
  phase: Phase
  /** The card already in the timeline, date shown, so everyone has somewhere to start. */
  anchor?: string
  /** The cards each player was dealt, by player id. */
  hands?: Record<string, string[]>
  /** The timeline as the host locked it: the cards in the room's order, then any nobody placed. */
  locked?: string[]
  /** Who placed each locked card. */
  owners?: Record<string, string>
  /** The cards nobody placed before the lock. */
  unplaced?: string[]
}

/** One player's placements, in their own `place.<id>` key: a position per card of their hand. */
export interface Placement {
  game: number
  at: Record<string, number>
}

/** A card in the shared timeline: its position and who put it there ('' for the anchor). */
export interface Slot {
  id: string
  pos: number
  owner: string
}

export const ROOM = 'timeline-shuffle-room'
export const MAX_NAME = 20

export const lobby = (game = 1): Stage => ({ game, phase: 'lobby' })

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

/** The cards from earliest to latest: the true order. */
export const trueOrder = (cards: Card[]) => [...cards].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))

const shuffled = <T>(list: T[], rand: () => number) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * How many cards the deal hands out, the anchor aside: every other card, or `perGuest` to each player
 * while the cards last.
 */
export const dealtCount = (cards: number, players: number, perGuest?: number) => {
  const rest = Math.max(0, cards - 1)
  return perGuest && perGuest >= 1 ? Math.min(rest, Math.floor(perGuest) * players) : rest
}

/** True when `perGuest` is set and there are too few cards to give every player that many. */
export const shortDeal = (cards: number, players: number, perGuest?: number) =>
  !!perGuest && perGuest >= 1 && players > 0 && dealtCount(cards, players, perGuest) < Math.floor(perGuest) * players

/**
 * The stage once the host deals: one card goes face up into the timeline as the anchor (one from the
 * middle of the story, so there is room on both sides), the rest are dealt round the players in turn.
 * With `perGuest`, the deal stops once each player has that many; the cards left over sit out.
 */
export const deal = (cards: Card[], players: Player[], s: Stage, perGuest?: number, rand: () => number = Math.random): Stage => {
  const order = trueOrder(cards)
  const middle = order.slice(Math.floor(order.length / 3), Math.ceil((order.length * 2) / 3))
  const anchor = middle.length ? middle[Math.floor(rand() * middle.length)].id : order[0]?.id
  const hands: Record<string, string[]> = Object.fromEntries(players.map((p) => [p.id, []]))
  shuffled(
    cards.filter((c) => c.id !== anchor),
    rand,
  )
    .slice(0, dealtCount(cards.length, players.length, perGuest))
    .forEach((c, i) => players.length && hands[players[i % players.length].id].push(c.id))
  return { game: s.game, phase: 'place', anchor, hands }
}

/** Whose hand a card is in this game. */
export const ownerOf = (s: Stage, card: string) => Object.entries(s.hands ?? {}).find(([, hand]) => hand.includes(card))?.[0]

/**
 * The shared timeline, earliest first: the anchor at 0 and every card its owner placed. A card counts
 * only from the hand it was dealt to and only for this game, so nobody moves someone else's card.
 */
export const timeline = (s: Stage, placementOf: (player: string) => Placement | undefined): Slot[] => {
  const slots: Slot[] = s.anchor ? [{ id: s.anchor, pos: 0, owner: '' }] : []
  for (const [player, hand] of Object.entries(s.hands ?? {})) {
    const p = placementOf(player)
    if (!p || p.game !== s.game || !p.at) continue
    for (const id of hand) {
      const pos = p.at[id]
      if (typeof pos === 'number' && Number.isFinite(pos)) slots.push({ id, pos, owner: player })
    }
  }
  return slots.sort((a, b) => a.pos - b.pos || a.id.localeCompare(b.id))
}

/**
 * The position for `card` dropped into gap `gap` of `slots` as they are shown (0 = before the first,
 * slots.length = after the last). The card itself is skipped, so moving a card never measures
 * against where it was.
 */
export const positionAt = (slots: Slot[], gap: number, card: string) => {
  const before = slots.slice(0, gap).filter((s) => s.id !== card).pop()?.pos
  const after = slots.slice(gap).find((s) => s.id !== card)?.pos
  if (before === undefined && after === undefined) return 1
  if (before === undefined) return after! - 1
  if (after === undefined) return before + 1
  return (before + after) / 2
}

/** The stage once the host locks the timeline: the room's order is fixed, unplaced cards are set aside. */
export const lock = (s: Stage, slots: Slot[]): Stage => {
  const placed = new Set(slots.map((x) => x.id))
  const unplaced = Object.values(s.hands ?? {})
    .flat()
    .filter((id) => !placed.has(id))
  const owners: Record<string, string> = {}
  for (const x of slots) if (x.owner) owners[x.id] = x.owner
  return { ...s, phase: 'reveal', locked: slots.map((x) => x.id), owners, unplaced }
}

/**
 * Indexes of one longest strictly increasing run (not necessarily adjacent) in `values`. A card in it
 * is "in place": the most cards that can stay put while the others move. One card off by a lot then
 * costs one card, not every card after it. Of equally long runs, the one ending earliest is kept.
 */
export const longestIncreasing = (values: number[]): number[] => {
  const tails: number[] = []
  const prev: number[] = new Array(values.length).fill(-1)
  values.forEach((v, i) => {
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (values[tails[mid]] < v) lo = mid + 1
      else hi = mid
    }
    if (lo > 0) prev[i] = tails[lo - 1]
    tails[lo] = i
  })
  const out: number[] = []
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) out.unshift(i)
  return out
}

export interface Result {
  /** Every placed card that is in place. */
  inPlace: Set<string>
  /** How many cards were dealt (the anchor does not count) and how many are in place. */
  total: number
  got: number
  /** Per player: cards they placed and how many of those are in place. */
  credit: Record<string, { placed: number; right: number }>
}

/** How the room did with the locked timeline. The anchor only helps: it never counts either way. */
export const score = (cards: Card[], s: Stage): Result => {
  const rank = new Map(trueOrder(cards).map((c, i) => [c.id, i]))
  const placed = (s.locked ?? []).filter((id) => id !== s.anchor && rank.has(id))
  const run = longestIncreasing(placed.map((id) => rank.get(id)!))
  const inPlace = new Set(run.map((i) => placed[i]))
  const credit: Result['credit'] = {}
  for (const player of Object.keys(s.hands ?? {})) credit[player] = { placed: 0, right: 0 }
  for (const id of placed) {
    const who = s.owners?.[id]
    if (!who) continue
    credit[who] ??= { placed: 0, right: 0 }
    credit[who].placed += 1
    if (inPlace.has(id)) credit[who].right += 1
  }
  const total = Object.values(s.hands ?? {}).reduce((n, hand) => n + hand.length, 0)
  return { inPlace, total, got: inPlace.size, credit }
}

/** The order the reveal ends in: every locked card, anchor and unplaced ones included, earliest first. */
export const revealedOrder = (cards: Card[], s: Stage) => {
  const shown = new Set([...(s.locked ?? []), ...(s.unplaced ?? [])])
  return trueOrder(cards)
    .filter((c) => shown.has(c.id))
    .map((c) => c.id)
}

/** Players from most cards in place to least, then fewest misses, then join order. */
export const ranking = (players: Player[], r: Result) =>
  [...players].sort(
    (a, b) =>
      (r.credit[b.id]?.right ?? 0) - (r.credit[a.id]?.right ?? 0) ||
      (r.credit[a.id]?.placed ?? 0) - (r.credit[a.id]?.right ?? 0) - ((r.credit[b.id]?.placed ?? 0) - (r.credit[b.id]?.right ?? 0)) ||
      a.seat - b.seat,
  )
