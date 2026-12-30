/*
 * What the teacher's screens read of the room, beyond the race itself: the team each student goes to when
 * a round starts, and how each team is doing while it plays (where it is stuck, who is quiet, who was
 * moved). Pure, no React, so `node --test` runs it (scripts/el-live-de-nico.test.mjs).
 */

import { teamAt, type Player, type Solve, type Stage } from './classroom.ts'
import { LOCKS, type LockId } from './math.ts'

type Spot = LockId | 'puerta'

/** Added to `joined` for a student the teacher moved: `proposeTeams` keeps the earliest joined in place. */
const MOVED_FIRST = 1e15

/**
 * Each student with the team they go to when the next round starts: the teacher's move first, then the
 * team they played the last round in (so "Nueva partida" keeps the teams), then their own pick. A student the
 * teacher moved counts as joined before everyone else, so `proposeTeams` moves someone else rather than undo
 * the teacher's choice. The order of the list stays the same.
 */
export function lobbyChoices(players: readonly Player[], moves: Record<string, string>, last: Stage | null): Player[] {
  const before = (id: string) => (last ? (Object.keys(last.teams).find((t) => last.teams[t].includes(id)) ?? null) : null)
  return players.map((p) => (moves[p.id] ? { ...p, team: moves[p.id], joined: p.joined - MOVED_FIRST } : { ...p, team: before(p.id) ?? p.team }))
}

/** Standing at a shut lock this long, with no wrong try, weighs as much as one wrong try there. */
export const STUCK_DWELL_MS = 2 * 60_000

/** Where each member of a round started (their seat's team), set by `startStage` and never changed. */
const seatTeam = (stage: Stage, id: string) => Object.keys(stage.seats).find((t) => stage.seats[t].includes(id)) ?? null
const teamNow = (stage: Stage, id: string) => Object.keys(stage.teams).find((t) => stage.teams[t].includes(id)) ?? null

/**
 * Who changed team during the round, for `team`: moved in (with the team they came from), moved out (with
 * the team they went to), and latecomers (no seat in the round: they arrived after it started).
 */
export function rosterChanges(stage: Stage, team: string): { movedIn: Record<string, string>; movedOut: Record<string, string>; late: string[] } {
  const movedIn: Record<string, string> = {}
  const movedOut: Record<string, string> = {}
  const late: string[] = []
  for (const id of stage.teams[team] ?? []) {
    const from = seatTeam(stage, id)
    if (!from) late.push(id)
    else if (from !== team) movedIn[id] = from
  }
  for (const id of stage.seats[team] ?? []) {
    const to = teamNow(stage, id)
    if (to && to !== team) movedOut[id] = to
  }
  return { movedIn, movedOut, late }
}

/**
 * When the team was first seen at each spot it stands at now, carried from `prev`: a spot it left is dropped,
 * a new one starts at `now`. The organizer keeps this per team between renders.
 */
export function trackDwell(prev: Partial<Record<Spot, number>>, at: Partial<Record<Spot, number>>, now: number): Partial<Record<Spot, number>> {
  const next: Partial<Record<Spot, number>> = {}
  for (const spot of Object.keys(at) as Spot[]) if (at[spot]) next[spot] = prev[spot] ?? now
  return next
}

export interface TeamWatch {
  /** Wrong tries this round, per lock and the door, made for this team (a moved student's stay where they were made). */
  fails: Partial<Record<Spot, number>>
  /** How many members here stand at each spot this round. */
  at: Partial<Record<Spot, number>>
  /**
   * The shut lock that weighs most: its wrong tries plus one per STUCK_DWELL_MS the team has stood at it
   * (`since`); ties go to where more of the team stands. Null when nothing weighs.
   */
  stuck: LockId | null
  /** Tries this round per member on the roster now. */
  triesBy: Record<string, number>
  /** Members here who have not tried anything this round. */
  quiet: string[]
  /** Members on the roster now who are not here. */
  away: string[]
  /** See `rosterChanges`. */
  movedIn: Record<string, string>
  movedOut: Record<string, string>
  late: string[]
}

/**
 * How `team` is doing. `present` is who is here (null when unknown: everyone counts as here). `spotLock`
 * says which lock (or the door) each studio spot is; a spot counts only in the round it was walked to.
 * `since` is when the team was first seen at each spot (see `trackDwell`), read against `now`. A wrong try
 * counts for the team it was made for (`teamAt`), so the class's totals count each try once.
 */
export function teamWatch(
  stage: Stage,
  team: string,
  players: readonly Player[],
  solved: Partial<Record<LockId, Solve>>,
  present: readonly string[] | null,
  spotLock: Record<string, Spot>,
  since: Partial<Record<Spot, number>> = {},
  now = 0,
): TeamWatch {
  const roster = stage.teams[team] ?? []
  const here = (id: string) => !present || present.includes(id)
  const fails: TeamWatch['fails'] = {}
  const at: TeamWatch['at'] = {}
  const triesBy: Record<string, number> = {}
  for (const p of players) {
    const mine = p.tries.filter((t) => t.n === stage.n)
    if (roster.includes(p.id)) triesBy[p.id] = mine.length
    for (const t of mine) if (!t.ok && teamAt(stage, p.id, t.at) === team) fails[t.lock] = (fails[t.lock] ?? 0) + 1
    const spot = (p as Player & { round?: number }).round === stage.n ? spotLock[p.spot] : undefined
    if (spot && roster.includes(p.id) && here(p.id)) at[spot] = (at[spot] ?? 0) + 1
  }
  const weight = (l: LockId) => (fails[l] ?? 0) + (at[l] && since[l] !== undefined ? Math.floor(Math.max(0, now - since[l]!) / STUCK_DWELL_MS) : 0)
  const shut = LOCKS.filter((l) => !solved[l] && weight(l) > 0)
  shut.sort((a, b) => weight(b) - weight(a) || (at[b] ?? 0) - (at[a] ?? 0))
  return {
    fails,
    at,
    stuck: shut[0] ?? null,
    triesBy,
    quiet: roster.filter((id) => here(id) && players.some((p) => p.id === id) && !triesBy[id]),
    away: roster.filter((id) => !here(id)),
    ...rosterChanges(stage, team),
  }
}
