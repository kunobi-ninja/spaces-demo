/*
 * One round as a team plays it: the room clock, the locks and who holds which part, the team's timer, and the
 * recognitions of the end screen. Pure, no React, so `node --test` runs it (scripts/el-live-de-nico.test.mjs);
 * the student screens and the organizer's build on the same functions, so every screen agrees.
 */

import {
  dealTeam,
  locksFor,
  missesOf,
  timeLeft,
  MAX_TRIES,
  type Attempt,
  type Done,
  type Hint,
  type Player,
  type Solve,
  type Stage,
} from './classroom.ts'
import { resolveLocks, type PlayLock } from './custom.ts'
import { LOCKS, teamSeed, type Level, type LockId } from './math.ts'

/** The 3-2-1 before a round: the organizer writes `startedAt` this far ahead of its clock. */
export const COUNTDOWN_MS = 3000

/** A clock difference this small is network delay, not a device whose clock is off. */
const SKEW_MIN_MS = 2000

/** This window's room clock: how far the organizer's clock is ahead of this device's, and the round it was read in. */
export interface RoomClock {
  offset: number
  n: number | null
}

/**
 * The room clock after a stage change this window saw happen. A start is written as the organizer's now plus
 * COUNTDOWN_MS, a pause as its now (`pausedAt`), an end as its now (`endedAt`), so each one read when it
 * arrives says how far the organizer's clock is from this one. A message that arrives late (a phone locked
 * through the teacher's pause, a slow network) can only make that reading too low, never too high, so within a
 * round the clock keeps the highest reading; a new round starts over from its own start. A reading within
 * SKEW_MIN_MS of the clock kept is network delay and changes nothing (of 0, for a new round).
 * `prev` is the stage seen before: `null` when the room had none, `undefined` when this window had not seen the
 * room yet (or was reconnecting): a stage found on arrival may be old, so it says nothing. `fresh` is false
 * when the change may have waited unseen: the page is hidden, or came back on screen less than
 * VISIBLE_SETTLE_MS ago (see `isFresh`); such a change is remembered but read no time off.
 * The room clock is `Date.now() + offset`.
 */
export function nextClock(prev: Stage | null | undefined, next: Stage | null, observedAt: number, clock: RoomClock, fresh = true): RoomClock {
  if (prev === undefined || !next || !fresh) return clock
  let theirs: number | null = null
  if (next.phase === 'play' && (!prev || next.n !== prev.n)) theirs = next.startedAt - COUNTDOWN_MS
  else if (prev && next.n === prev.n && prev.phase === 'play' && next.phase === 'paused') theirs = next.pausedAt
  else if (prev && next.n === prev.n && prev.phase === 'play' && next.phase === 'end') theirs = next.endedAt
  if (theirs === null || !Number.isFinite(theirs)) return clock
  const reading = theirs - observedAt
  if (clock.n !== next.n) return { offset: Math.abs(reading) > SKEW_MIN_MS ? reading : 0, n: next.n }
  return reading > clock.offset + SKEW_MIN_MS ? { offset: reading, n: next.n } : clock
}

/** How long a page must have been back on screen before a stage change it shows counts as seen happen. */
export const VISIBLE_SETTLE_MS = 1000

/**
 * Whether a stage change seen at `now` was seen as it happened: the page is on screen (`visible`) and has been
 * since `visibleSince`, at least VISIBLE_SETTLE_MS. A phone that slept in the lobby wakes up to a round start
 * already old; read as new, it would set the clock behind.
 */
export const isFresh = (visible: boolean, visibleSince: number, now: number): boolean => visible && now - visibleSince >= VISIBLE_SETTLE_MS

/** What changes in a stage that a window watches for: the round, its phase and its times. */
export const stageSig = (s: Stage | null): string => (s ? `${s.n}:${s.phase}:${s.startedAt}:${s.pausedAt}:${s.endedAt}:${s.pausedTotal}` : '-')

/**
 * The room clock after a write stamped with the organizer's clock (`at`) was seen arrive, mid-round: the lead's
 * beat (every LEAD_BEAT_MS) or a move's `joins` entry. A student who joined after the start saw no start to
 * read; the next beat sets the clock, within a beat of arriving. As with `nextClock`, a late arrival only
 * reads too low, so within a round the clock keeps the highest reading.
 */
export function clockFromWrite(stage: Stage | null, at: number, observedAt: number, clock: RoomClock): RoomClock {
  if (!stage || (stage.phase !== 'play' && stage.phase !== 'paused') || !Number.isFinite(at)) return clock
  const reading = at - observedAt
  if (clock.n !== stage.n) return { offset: Math.abs(reading) > SKEW_MIN_MS ? reading : 0, n: stage.n }
  return reading > clock.offset + SKEW_MIN_MS ? { offset: reading, n: stage.n } : clock
}

/** The newest organizer-stamped write in the room: the lead's beat or the last move. Null when there is none. */
export function lastWriteAt(stage: Stage | null, lead: { at: number } | null): number | null {
  const joins = stage?.joins ?? []
  const times = [lead?.at, joins[joins.length - 1]?.at].filter((t): t is number => Number.isFinite(t))
  return times.length ? Math.max(...times) : null
}

/** What a window remembers of the stage it saw, for its room clock. `wrote`: the newest `lastWriteAt` seen. */
export interface Seen {
  stage: Stage | null | undefined
  sig: string
  clock: RoomClock
  wrote?: number | null
}

export const UNSEEN: Seen = { stage: undefined, sig: '', clock: { offset: 0, n: null } }

/**
 * The window's memory after seeing the room. While the room is not open or is reconnecting, it forgets the
 * stage (keeping the clock), so what it finds when it is back counts as found on arrival, not as a change.
 * `wrote` (see `lastWriteAt`) changing, seen fresh after arrival, is read as well (`clockFromWrite`).
 */
export function observeStage(seen: Seen, stage: Stage | null, live: boolean, observedAt: number, fresh: boolean, wrote: number | null = null): Seen {
  if (!live) return seen.stage === undefined ? seen : { ...seen, stage: undefined, sig: '', wrote: undefined }
  const sig = stageSig(stage)
  const arrived = seen.stage === undefined
  let clock = arrived || sig !== seen.sig ? nextClock(seen.stage, stage, observedAt, seen.clock, fresh) : seen.clock
  if (!arrived && fresh && wrote !== null && wrote !== seen.wrote && seen.wrote !== undefined) clock = clockFromWrite(stage, wrote, observedAt, clock)
  if (!arrived && sig === seen.sig && wrote === seen.wrote) return seen
  return { stage, sig, clock, wrote }
}

/* ---------- My own value ---------- */

const tryKey = (t: Attempt) => `${t.n}|${t.lock}|${t.at}|${t.ok ? 1 : 0}|${t.answer}`

/**
 * My `p.<id>` as this window knows it: the room's value with what this window wrote or is about to write on
 * top (`local`). Plain fields come from `local`; the tries are both lists joined (never one dropping the
 * other's), cut to MAX_TRIES as `addAttempt` cuts them; `miss` never goes back: the later round, or the higher
 * count in the same round. So a value the room had already moved past never takes anything away from it.
 */
export function mergeMine(room: Partial<Player> | undefined, local: Partial<Player>): Partial<Player> {
  const base = room ?? {}
  const out: Partial<Player> = { ...base, ...local }
  const seen = new Set<string>()
  const tries: Attempt[] = []
  for (const t of [...(base.tries ?? []), ...(local.tries ?? [])]) {
    if (!t || seen.has(tryKey(t))) continue
    seen.add(tryKey(t))
    tries.push(t)
  }
  tries.sort((a, b) => a.at - b.at)
  const round = tries.reduce((n, t) => Math.max(n, t.n), -Infinity)
  while (tries.length > MAX_TRIES) {
    let drop = tries.findIndex((t) => t.n !== round)
    if (drop < 0) drop = tries.slice(0, -1).findIndex((t) => t.ok)
    tries.splice(Math.max(0, drop), 1)
  }
  if (base.tries || local.tries) out.tries = tries
  const [a, b] = [base.miss, local.miss]
  if (a && b) out.miss = a.n !== b.n ? (a.n > b.n ? a : b) : { n: a.n, count: Math.max(a.count, b.count) }
  if (base.emote && local.emote && base.emote.at > local.emote.at) out.emote = base.emote
  return out
}

/** Two room values hold the same thing (key order aside, as a host may rebuild them). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined)
  const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined)
  if (ka.length !== kb.length) return false
  return ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

/**
 * A window's own write is done showing on top of the room once the room holds what was sent, or changed from
 * the value it had when it was sent (another of this person's windows, or the organizer taking it out). Compared
 * by content: a host may answer before its new state arrives, and every state update rebuilds the values.
 */
export function overlaySettled(room: unknown, base: unknown, sent: unknown): boolean {
  if (sent === undefined) return false
  return sameValue(room, sent) || !sameValue(room, base)
}

/** A write the room did not take but may on a second try: not open, a link that failed, too many at once. */
export const retryableWrite = (status: string): boolean => status === 'unavailable' || status === 'over_budget' || status === 'not_joined'

/** The fewest teams the teacher can pick: one for a handful of students, two (a race) from 6 on. */
export const minTeams = (students: number): number => (students < 6 ? 1 : 2)

/**
 * How many teams the lobby offers when the organizer has not said: one per five students, 2 to `available`
 * (a single team under six students, as `proposeTeams` makes).
 */
export function defaultTeamCount(students: number, available: number): number {
  if (available < 1) return 0
  if (students < 6) return 1
  return Math.max(1, Math.min(available, Math.max(2, Math.round(students / 5))))
}

/**
 * The teams the students' lobby offers to pick from, the count the teacher's setup shows: the teacher's
 * setting, at least `minTeams`; before they set one, `defaultTeamCount` (one team under six students, as the
 * proposal makes). A setting is kept while the class is still arriving, so the first five of a class of 30
 * can already pick among its teams.
 */
export function lobbyTeamCount(students: number, configured: number | undefined, available: number): number {
  if (available < 1) return 0
  if (configured === undefined) return defaultTeamCount(students, available)
  return Math.min(available, Math.max(minTeams(students), configured))
}

/** Where the dealing of a team's parts starts, so the first seat does not always get the first part. */
export const dealOffset = (seed: number, team: string): number => teamSeed(seed, `deal:${team}`) % 997

/** The locks of every team this round, the data file's questions in place (see custom.ts). */
export function roundLocks(stage: Stage, teamOrder: readonly string[], level: Level, doorWord: string, dataLocks: Partial<Record<LockId, unknown>>): Record<string, PlayLock[]> {
  const out: Record<string, PlayLock[]> = {}
  for (const [team, locks] of Object.entries(locksFor(stage, teamOrder, level, doorWord))) out[team] = resolveLocks(locks, dataLocks)
  return out
}

/** Who holds each part of `team` (part id → player id), with the members present. */
export function teamHolders(stage: Stage, team: string, locks: readonly PlayLock[], present: readonly string[]): Record<string, string> {
  return dealTeam(
    locks.flatMap((l) => l.parts),
    stage.seats[team] ?? [],
    present,
    dealOffset(stage.seed, team),
  )
}

/** The members of `team` who are here: its current roster, only those present when `present` is known. */
export function presentOf(stage: Stage, team: string, present: readonly string[] | null): string[] {
  const roster = stage.teams[team] ?? []
  return present ? roster.filter((id) => present.includes(id)) : [...roster]
}

/**
 * Who held each team's parts at the end of the round, for the report's "data they brought": dealt as the
 * game deals them, to the team's roster then, only those present when `present` is known. Someone who left
 * mid-round is not credited with parts their teammates were holding by the end.
 */
export function endHolders(stage: Stage, locks: Readonly<Record<string, readonly PlayLock[]>>, present: readonly string[] | null): Record<string, Record<string, string>> {
  return Object.fromEntries(Object.keys(stage.teams).map((t) => [t, teamHolders(stage, t, locks[t] ?? [], presentOf(stage, t, present))]))
}

/** Seconds the team has left (see `timeLeft`), with the wrong tries of everyone who played for it. */
export function teamTimeLeft(stage: Stage, team: string, players: readonly Player[], now: number, limitSec: number, penaltySec: number): number {
  return timeLeft(stage, now, limitSec, missesOf(team, players, stage), penaltySec)
}

/** A team's tries on `lock` this round, everyone's, as normalised answers: a repeat costs nothing. */
export function triedAnswers(players: readonly Player[], members: readonly string[], n: number, lock: LockId | 'puerta'): Set<string> {
  const out = new Set<string>()
  for (const p of players) {
    if (!members.includes(p.id)) continue
    for (const t of p.tries) if (t.n === n && t.lock === lock && !t.ok) out.add(sameAnswer(String(t.answer)))
  }
  return out
}

/** How two answers are compared to tell a repeat: case, spaces and the decimal mark aside. */
export const sameAnswer = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .slice(0, 24)

/** This player's tries on `lock` in round `n`. */
export const triesOn = (player: Pick<Player, 'tries'> | undefined, n: number, lock: LockId | 'puerta'): number =>
  player?.tries.filter((t) => t.n === n && t.lock === lock).length ?? 0

/** The viewers waiting, from `start` to `goal` as the team's time runs. */
export function viewersAt(elapsedSec: number, limitSec: number, start: number, goal: number): number {
  const share = limitSec > 0 ? Math.min(1, Math.max(0, elapsedSec / limitSec)) : 0
  // Faster at first and near the end, as a live stream fills.
  const eased = 0.5 - Math.cos(Math.PI * share) / 2
  return Math.round(start + (goal - start) * (0.35 * share + 0.65 * eased))
}

/** `m:ss`. */
export function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/* ---------- The end screen ---------- */

/**
 * What the end screen says about each person: always something they did well, never their errors.
 * `door` opened the door; `opened` the locks they opened (`locks`); `first` made the team's first try;
 * `hint` asked for a hint that helped (its lock was opened); `data` held a part of a lock the team opened
 * (`locks` names those); `tried` tried at least once; `crew` the rest.
 */
export type Recognition =
  | { kind: 'door' }
  | { kind: 'opened'; locks: LockId[] }
  | { kind: 'first' }
  | { kind: 'hint'; lock: LockId | 'puerta' }
  | { kind: 'data'; locks: LockId[] }
  | { kind: 'tried' }
  | { kind: 'crew' }

/**
 * One recognition per member, in that order of importance. `first` goes to one person only. `holders` is the
 * team's part holders; `members` everyone who played for the team.
 */
export function recognitions(input: {
  n: number
  members: readonly string[]
  players: readonly Player[]
  solved: Partial<Record<LockId, Solve>>
  done: Done | null
  hints: readonly Hint[]
  holders: Record<string, string>
}): Record<string, Recognition> {
  const { n, members, players, solved, done, hints, holders } = input
  const out: Record<string, Recognition> = {}
  const triesOf = (id: string) => players.find((p) => p.id === id)?.tries.filter((t) => t.n === n) ?? []
  let first: { id: string; at: number } | null = null
  for (const id of members) {
    for (const t of triesOf(id)) if (!first || t.at < first.at || (t.at === first.at && id < first.id)) first = { id, at: t.at }
  }
  for (const id of members) {
    const opened = LOCKS.filter((l) => solved[l]?.by === id)
    const helped = hints.find((h) => h.by === id && (h.lock === 'puerta' ? !!done : !!solved[h.lock as LockId]))
    const used = LOCKS.filter((l) => solved[l] && Object.entries(holders).some(([part, who]) => who === id && part.startsWith(`${l}.`)))
    if (done?.by === id) out[id] = { kind: 'door' }
    else if (opened.length) out[id] = { kind: 'opened', locks: opened }
    else if (first?.id === id) out[id] = { kind: 'first' }
    else if (helped) out[id] = { kind: 'hint', lock: helped.lock }
    else if (used.length) out[id] = { kind: 'data', locks: used }
    else if (triesOf(id).length) out[id] = { kind: 'tried' }
    else out[id] = { kind: 'crew' }
  }
  return out
}

/** A round's limit (seconds), hints per team and seconds a wrong try costs, from the data file and what it is played with. */
export function roundRules(data: { minutes: unknown; hints: unknown; penaltySeconds: unknown }, played: { minutes?: number }): { limit: number; maxHints: number; penalty: number } {
  return {
    limit: Math.max(1, Number(played.minutes ?? data.minutes) || 15) * 60,
    maxHints: Math.max(0, Math.floor(Number(data.hints) || 0)),
    penalty: Math.max(0, Number(data.penaltySeconds) || 0),
  }
}

/** The room refused a window (`SessionRefusal`) because it has no place left for it. */
export const roomIsFull = (refusal: { status: string; budget?: string } | undefined): boolean =>
  refusal?.status === 'over_budget' && refusal.budget === 'participants'
