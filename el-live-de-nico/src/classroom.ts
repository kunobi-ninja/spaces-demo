/*
 * The classroom of "El live de Nico": one Kunobi room shared by a whole class split into teams, plus the
 * teacher (organizer). Pure logic over the room's flat map: key builders, readers, teams, clock, dealing and
 * the filtering of what does not belong to a team. No I/O; `node --test` runs it directly
 * (scripts/el-live-de-nico.test.mjs).
 *
 * Room rules cannot limit a `once` key to one team, so every window ignores a `solved`, `hint` or `done`
 * whose author is not on that team. `solved` and `done` keys carry their author, so an outsider's write
 * cannot take the place of the team's.
 *
 * Times (`at`, `startedAt`, `now`…) are milliseconds, already corrected for clock skew by the caller.
 */

import { LEVELS, LOCKS, makeClassLocks, type Level, type LockGen, type LockId } from './math.ts'

export type LockOrDoor = LockId | 'puerta'

export interface Attempt {
  /** The round it was made in. */
  n: number
  lock: LockOrDoor
  answer: string
  ok: boolean
  at: number
}

/** A student's own value, `p.<id>`. */
export interface Player {
  id: string
  name: string
  ch: number
  /** The team picked in the lobby. */
  team: string | null
  spot: string
  /** The round `spot` was picked in: a spot from an earlier round is not where the student stands now. */
  round?: number
  emote?: { e: string; at: number }
  /** The log of what was tried, at most MAX_TRIES. */
  tries: Attempt[]
  /** Wrong tries in round `n`, all of them: the log is capped, this count is what costs time. */
  miss?: { n: number; count: number }
  joined: number
}

/** `stage`, written by the organizer. */
export interface Stage {
  phase: 'lobby' | 'play' | 'paused' | 'end'
  /** Round number. */
  n: number
  seed: number
  startedAt: number
  pausedAt: number | null
  /** Milliseconds spent in pauses already over. */
  pausedTotal: number
  /**
   * Team id → current members: a latecomer or a moved student is written in a new stage. The set of team ids
   * stays the same for the whole round, or the locks of the other teams would change.
   */
  teams: Record<string, string[]>
  /** Team id → members when the round started, never rewritten during it: parts are dealt to these. */
  seats: Record<string, string[]>
  endedAt: number | null
  /** The level and minutes the round is played with, copied from `config` at the start (see `playedWith`). */
  level?: Level
  minutes?: number
  /** Who joined which team during the round and when (moves and latecomers), oldest first. See `teamAt`. */
  joins?: Join[]
}

export interface Join {
  id: string
  team: string
  at: number
}
/** Joins a stage keeps: far more than a class makes in a round, well inside one op. */
const MAX_JOINS = 120

/** `config`, written by the organizer. */
export interface Config {
  level: Level
  minutes: number
  teamCount: number
}

export interface Solve {
  by: string
  at: number
  /** That student's tries on this lock in this round, the right one included. */
  tries: number
  /** Seconds the team had played when it opened the lock, written by the solver as `elapsedPlay(stage, at)`. */
  sec: number
}

export interface Hint {
  by: string
  at: number
  lock: LockOrDoor
}

export interface Done {
  by: string
  at: number
  /** Seconds the team had played when it opened the door, see `elapsedPlay`. */
  sec: number
}

export type Solved = Record<string, Partial<Record<LockId, Solve>>>

/* ---------- Keys ---------- */

export const playerKey = (id: string) => `p.${id}`
export const solvedKey = (n: number, team: string, lock: LockId, by: string) => `solved.${n}.${team}.${lock}.${by}`
export const hintKey = (n: number, team: string, k: number) => `hint.${n}.${team}.${k}`
export const doneKey = (n: number, team: string, by: string) => `done.${n}.${team}.${by}`

/* ---------- Readers ---------- */

export const MAX_NAME = 16
export const MAX_TRIES = 30
/** Characters kept of a typed answer, so a whole class stays well under the room's 256 KB. */
export const MAX_ANSWER = 24

export const cleanName = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) : '')

const record = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

/**
 * The player with one more try, the value to write. A wrong one adds to `miss`, which starts again in a new
 * round. The log keeps at most MAX_TRIES, each answer cut to MAX_ANSWER, dropping other rounds first, then
 * right tries, then the oldest. Check the answer before this, on the full text.
 */
export function addAttempt(player: Player, attempt: Attempt): Player {
  const tries = [...player.tries, { ...attempt, answer: attempt.answer.trim().slice(0, MAX_ANSWER) }]
  while (tries.length > MAX_TRIES) {
    let out = tries.findIndex((t) => t.n !== attempt.n)
    // Never the one just added.
    if (out < 0) out = tries.slice(0, -1).findIndex((t) => t.ok)
    tries.splice(Math.max(0, out), 1)
  }
  if (attempt.ok) return { ...player, tries }
  const before = player.miss?.n === attempt.n ? player.miss.count : 0
  return { ...player, tries, miss: { n: attempt.n, count: before + 1 } }
}

/** Players who wrote `p.<id>` with a name, only the present ones when `present` is given, first joined first. */
export function playersIn(state: Record<string, unknown>, present?: readonly string[] | null): Player[] {
  const here = present ? new Set(present) : null
  const out: Player[] = []
  for (const key in state) {
    if (!key.startsWith('p.')) continue
    const id = key.slice(2)
    const v = record(state[key]) as Partial<Player> | null
    if (!v || !cleanName(v.name) || (here && !here.has(id))) continue
    out.push({
      ...v,
      id,
      name: cleanName(v.name),
      ch: Number.isInteger(v.ch) ? (v.ch as number) : 0,
      team: typeof v.team === 'string' ? v.team : null,
      spot: typeof v.spot === 'string' ? v.spot : '',
      tries: Array.isArray(v.tries) ? v.tries.filter((t) => record(t) !== null).slice(-MAX_TRIES) : [],
      joined: Number(v.joined) || 0,
      miss: missIn(v.miss),
      emote: emoteIn(v.emote),
      round: Number.isInteger(v.round) ? v.round : undefined,
    })
  }
  return out.sort(byJoined)
}

/** Another student's emote, kept only when it is one this page wrote: a code and a finite time. */
function emoteIn(v: unknown): Player['emote'] {
  const emote = record(v)
  return emote && typeof emote.e === 'string' && Number.isFinite(emote.at) ? { e: emote.e, at: emote.at as number } : undefined
}

function missIn(v: unknown): Player['miss'] {
  const miss = record(v)
  return miss && Number.isInteger(miss.n) && Number.isInteger(miss.count) && (miss.count as number) > 0
    ? { n: miss.n as number, count: miss.count as number }
    : undefined
}

const byJoined = (a: Player, b: Player) => a.joined - b.joined || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

const PHASES: readonly Stage['phase'][] = ['lobby', 'play', 'paused', 'end']

function rosters(v: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [team, ids] of Object.entries(record(v) ?? {})) if (Array.isArray(ids)) out[team] = ids.map(String)
  return out
}

export function stageIn(state: Record<string, unknown>): Stage | null {
  const v = record(state.stage) as Partial<Stage> | null
  if (!v || !PHASES.includes(v.phase as Stage['phase']) || !Number.isInteger(v.n)) return null
  return {
    phase: v.phase as Stage['phase'],
    n: v.n as number,
    seed: Number(v.seed) >>> 0,
    startedAt: Number(v.startedAt) || 0,
    pausedAt: typeof v.pausedAt === 'number' ? v.pausedAt : null,
    pausedTotal: Number(v.pausedTotal) || 0,
    teams: rosters(v.teams),
    seats: rosters(v.seats),
    endedAt: typeof v.endedAt === 'number' ? v.endedAt : null,
    ...(LEVELS.includes(v.level as Level) ? { level: v.level as Level } : {}),
    ...(Number(v.minutes) > 0 ? { minutes: Number(v.minutes) } : {}),
    ...(Array.isArray(v.joins) ? { joins: joinsIn(v.joins) } : {}),
  }
}

const joinsIn = (list: unknown[]): Join[] =>
  list
    .filter((j): j is Join => !!j && typeof (j as Join).id === 'string' && typeof (j as Join).team === 'string' && Number.isFinite((j as Join).at))
    .map((j) => ({ id: j.id, team: j.team, at: j.at }))
    .slice(-MAX_JOINS)

/** `stage` with `joins` added at the end (the oldest dropped past MAX_JOINS). */
export const withJoins = (stage: Stage, add: readonly Join[]): Stage => (add.length ? { ...stage, joins: [...(stage.joins ?? []), ...add].slice(-MAX_JOINS) } : stage)

/**
 * The team `id` played for at time `at` of the round: the last team they joined by then, else the one they
 * were seated in at the start, else the first they joined (a latecomer's try is never before that). Null when
 * the round never had them.
 */
export function teamAt(stage: Stage, id: string, at: number): string | null {
  const mine = (stage.joins ?? []).filter((j) => j.id === id)
  const before = mine.filter((j) => j.at <= at)
  if (before.length) return before[before.length - 1].team
  return Object.keys(stage.seats).find((t) => stage.seats[t].includes(id)) ?? mine[0]?.team ?? Object.keys(stage.teams).find((t) => stage.teams[t].includes(id)) ?? null
}

/** The team `id` ended (or is) in: the roster they are on, else the last team they joined, else their seat. */
export function finalTeam(stage: Stage, id: string): string | null {
  const joins = (stage.joins ?? []).filter((j) => j.id === id)
  return (
    Object.keys(stage.teams).find((t) => stage.teams[t].includes(id)) ??
    joins[joins.length - 1]?.team ??
    Object.keys(stage.seats).find((t) => stage.seats[t].includes(id)) ??
    null
  )
}

/**
 * The level and minutes of what is on screen: once a round has started, the ones it started with (the
 * teacher may already be changing `config` for the next one); in the lobby, or for a stage written before
 * they were copied, the config's. Each is undefined when neither says.
 */
export function playedWith(stage: Stage | null, config: Config | null): { level?: Level; minutes?: number } {
  const round = stage && stage.phase !== 'lobby' ? stage : null
  return { level: round?.level ?? config?.level, minutes: round?.minutes ?? config?.minutes }
}

export function configIn(state: Record<string, unknown>): Config | null {
  const v = record(state.config) as Partial<Config> | null
  if (!v || !LEVELS.includes(v.level as Level) || !(Number(v.minutes) > 0) || !Number.isInteger(v.teamCount)) return null
  return { level: v.level as Level, minutes: Number(v.minutes), teamCount: v.teamCount as number }
}

/** The organizer's reassignments, player id → team. */
export function movesIn(state: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [id, team] of Object.entries(record(state.moves) ?? {})) if (typeof team === 'string') out[id] = team
  return out
}

/** Extra hints given by the organizer, per team. */
export function grantIn(state: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [team, k] of Object.entries(record(state.grant) ?? {})) if (Number.isInteger(k) && (k as number) > 0) out[team] = k as number
  return out
}

/* ---------- Teams ---------- */

/**
 * While playing (and at the end) the roster of the stage decides; in the lobby, the organizer's move and
 * else the player's own choice.
 */
export function teamOf(playerId: string, stage: Stage | null, moves: Record<string, string>, players: readonly Player[]): string | null {
  if (stage && stage.phase !== 'lobby') return Object.keys(stage.teams).find((t) => stage.teams[t].includes(playerId)) ?? null
  return moves[playerId] ?? players.find((p) => p.id === playerId)?.team ?? null
}

const TEAM_MIN = 3
const TEAM_MAX = 6

export interface Proposal {
  /** Only teams with members, in `teamIds` order. */
  teams: Record<string, string[]>
  /** Everyone who ends up somewhere other than their choice. */
  moved: { id: string; from: string | null; to: string }[]
  /** How many teams this makes. */
  teamCount: number
  /**
   * Why that is not the number asked for: teams of 3 to 6 cannot make it ('sizeLimits'), or it would move
   * more people out of the team they chose ('keptChoices'). Null when it is the number asked for.
   */
  reason: 'keptChoices' | 'sizeLimits' | null
}

interface Split {
  kept: number
  squares: number
  sizes: number[]
}

/**
 * How many members each team gets (0 = unused): teams of 3 to `max` that add up to everyone. In order of
 * importance: the most people stay where they chose, the number of teams is closest to `wanted`, and the
 * sizes are even.
 */
function splitSizes(chosen: number[], total: number, wanted: number, max: number): number[] {
  // best.get(`${members}:${teams}`) over the teams seen so far.
  let best = new Map<string, Split>([['0:0', { kept: 0, squares: 0, sizes: [] }]])
  for (const choosers of chosen) {
    const next = new Map<string, Split>()
    for (const [key, split] of best) {
      const [members, used] = key.split(':').map(Number)
      for (let size = 0; size <= max && members + size <= total; size++) {
        if (size > 0 && size < TEAM_MIN) continue
        const to = `${members + size}:${used + (size ? 1 : 0)}`
        const made = { kept: split.kept + Math.min(size, choosers), squares: split.squares + size * size, sizes: [...split.sizes, size] }
        const held = next.get(to)
        if (!held || made.kept > held.kept || (made.kept === held.kept && made.squares < held.squares)) next.set(to, made)
      }
    }
    best = next
  }
  const ends = chosen
    .map((_, i) => ({ used: i + 1, split: best.get(`${total}:${i + 1}`) }))
    .filter((e): e is { used: number; split: Split } => !!e.split)
    .sort((a, b) => b.split.kept - a.split.kept || Math.abs(a.used - wanted) - Math.abs(b.used - wanted) || a.split.squares - b.split.squares)
  return ends[0].split.sizes
}

/**
 * Teams of 3 to 6 moving the fewest people; under 6 players, a single team. `players[].team` is each one's
 * current choice (apply the organizer's moves first, see `teamOf`). The first `teamCount` of `teamIds` are
 * on offer, more when they cannot hold everyone. Deterministic: earliest joined keep their place.
 */
export function proposeTeams(players: readonly Player[], teamCount: number, teamIds: readonly string[]): Proposal {
  const order = [...players].sort(byJoined)
  const total = order.length
  if (!total || !teamIds.length) return { teams: {}, moved: [], teamCount: 0, reason: null }
  const count = Math.max(1, Math.min(teamCount, teamIds.length))
  const offered = teamIds.slice(0, Math.max(count, Math.ceil(total / TEAM_MAX)))
  const choosers = offered.map((t) => order.filter((p) => p.team === t))

  let sizes: number[]
  if (total < 2 * TEAM_MIN) {
    const lead = choosers.reduce((b, c, i) => (c.length > choosers[b].length ? i : b), 0)
    sizes = offered.map((_, i) => (i === lead ? total : 0))
  } else {
    const max = Math.max(TEAM_MAX, Math.ceil(total / offered.length))
    sizes = splitSizes(choosers.map((c) => c.length), total, count, max)
  }

  const members = offered.map((_, i) => choosers[i].slice(0, sizes[i]))
  const placed = new Set(members.flat())
  const pool = order.filter((p) => !placed.has(p))
  const made = sizes.filter(Boolean).length
  const possible =
    teamCount >= 1 &&
    teamCount <= teamIds.length &&
    (total < 2 * TEAM_MIN ? teamCount === 1 : teamCount * TEAM_MIN <= total && total <= teamCount * TEAM_MAX)
  const reason = made === teamCount ? null : possible ? 'keptChoices' : 'sizeLimits'
  const out: Proposal = { teams: {}, moved: [], teamCount: made, reason }
  offered.forEach((team, i) => {
    const added = pool.splice(0, sizes[i] - members[i].length)
    out.moved.push(...added.filter((p) => p.team !== team).map((p) => ({ id: p.id, from: p.team, to: team })))
    if (sizes[i]) out.teams[team] = [...members[i], ...added].sort(byJoined).map((p) => p.id)
  })
  return out
}

/**
 * The team a latecomer joins: the one with the fewest members present, then the shortest roster, then by id.
 * A team nobody is left in is passed over, so the latecomer does not play alone. '' when there are no teams.
 */
export function latecomerTeam(stage: Stage, presentByTeam: Record<string, readonly string[]>): string {
  const here = (t: string) => presentByTeam[t]?.length ?? 0
  const teams = Object.keys(stage.teams)
  const staffed = teams.filter((t) => here(t) > 0)
  const ranked = (staffed.length ? staffed : teams).sort(
    (a, b) => here(a) - here(b) || stage.teams[a].length - stage.teams[b].length || (a < b ? -1 : 1),
  )
  return ranked[0] ?? ''
}

/**
 * The stage with `playerId` moved to `team` mid-round at `at` (room clock): off every other roster, onto that
 * one (last), and the move kept in `joins`. Seats stay as they were, so nobody's parts change; the tries made
 * before the move stay with the team they left (see `teamAt`). The same stage when the round is not running,
 * the team is not playing, or the student is already there.
 */
export function moveInStage(stage: Stage, playerId: string, team: string, at: number): Stage {
  if ((stage.phase !== 'play' && stage.phase !== 'paused') || !Object.hasOwn(stage.teams, team) || stage.teams[team].includes(playerId)) return stage
  const teams = Object.fromEntries(Object.entries(stage.teams).map(([t, ids]) => [t, ids.filter((id) => id !== playerId)]))
  teams[team] = [...teams[team], playerId]
  return withJoins({ ...stage, teams }, [{ id: playerId, team, at }])
}

/**
 * The stage without `playerId` on any roster: for someone who became the organizer mid-round. Seats stay, so
 * their parts go to the teammates present (see `dealTeam`) and nobody else's change. The same stage when the
 * round is not running or they are on no roster.
 */
export function removeFromStage(stage: Stage, playerId: string): Stage {
  if ((stage.phase !== 'play' && stage.phase !== 'paused') || !Object.values(stage.teams).some((ids) => ids.includes(playerId))) return stage
  return { ...stage, teams: Object.fromEntries(Object.entries(stage.teams).map(([t, ids]) => [t, ids.filter((id) => id !== playerId)])) }
}

/**
 * The organizer window that runs the round's automatic writes (latecomers, the end): host key `lead`,
 * `{ id: '<actor>#<window>', at }`. The lead writes `at` (room clock) every LEAD_BEAT_MS while a round runs;
 * any explicit organizer action also makes its window the lead. A lead not heard from for LEAD_STALE_MS is
 * gone (its tab closed, the app quit, the phone asleep): another organizer window claims it.
 */
export interface Lead {
  id: string
  at: number
}
export const LEAD_BEAT_MS = 5_000
export const LEAD_STALE_MS = 15_000

export function leadIn(state: Record<string, unknown>): Lead | null {
  const v = record(state.lead) as Partial<Lead> | null
  return v && typeof v.id === 'string' && v.id && Number.isFinite(v.at) ? { id: v.id, at: v.at as number } : null
}

/**
 * What this organizer window (`me`, its lead id) does about the automatic writes at `now` (room clock):
 * `lead` when it is the lead; `claim` when there is no lead or it has not been heard from for LEAD_STALE_MS;
 * `follow` while another window leads. Two tabs with the same id (a duplicated tab copies sessionStorage)
 * both lead: their writes go through the same rebuilt-from-state queue, so that is accepted.
 */
export function leaderOf(lead: Lead | null, me: string | undefined, now: number): 'lead' | 'claim' | 'follow' {
  if (!me) return 'follow'
  if (lead?.id === me) return 'lead'
  return !lead || now - lead.at > LEAD_STALE_MS ? 'claim' : 'follow'
}

/* ---------- The round ---------- */

/*
 * The organizer's transitions. Each gives the stage to write, or the same stage when it does not apply.
 */

const copy = (teams: Record<string, readonly string[]>) => Object.fromEntries(Object.entries(teams).map(([t, ids]) => [t, [...ids]]))

/**
 * The next round, with these teams as its seats. `startedAt` is when the countdown ends; `play` the level and
 * minutes it is played with, kept in the stage for the whole round.
 */
export function startStage(
  prev: Stage | null,
  teams: Record<string, readonly string[]>,
  seed: number,
  startedAt: number,
  play?: { level: Level; minutes: number },
): Stage {
  if (prev && (prev.phase === 'play' || prev.phase === 'paused')) return prev
  return {
    ...(play ? { level: play.level, minutes: play.minutes } : {}),
    phase: 'play',
    n: (prev?.n ?? 0) + 1,
    seed: seed >>> 0,
    startedAt,
    pausedAt: null,
    pausedTotal: 0,
    teams: copy(teams),
    seats: copy(teams),
    endedAt: null,
  }
}

export function pauseStage(stage: Stage, now: number): Stage {
  return stage.phase === 'play' ? { ...stage, phase: 'paused', pausedAt: now } : stage
}

export function resumeStage(stage: Stage, now: number): Stage {
  if (stage.phase !== 'paused') return stage
  // A pause during the countdown only counts from the start, or the team would gain the seconds before it.
  const paused = stage.pausedAt === null ? 0 : Math.max(0, now - Math.max(stage.pausedAt, stage.startedAt))
  return { ...stage, phase: 'play', pausedAt: null, pausedTotal: stage.pausedTotal + paused }
}

/** A paused round ends when it was paused. */
export function endStage(stage: Stage, now: number): Stage {
  if (stage.phase !== 'play' && stage.phase !== 'paused') return stage
  return { ...stage, phase: 'end', endedAt: stage.phase === 'paused' ? (stage.pausedAt ?? now) : now, pausedAt: null }
}

/* ---------- Clock ---------- */

/**
 * Seconds played at `now`: since the start, pauses aside; it stands still while paused and after the end.
 * 0 in the lobby and during the countdown.
 */
export function elapsedPlay(stage: Stage, now: number): number {
  if (stage.phase === 'lobby') return 0
  const until = stage.phase === 'play' ? now : (stage.pausedAt ?? (stage.phase === 'end' ? (stage.endedAt ?? now) : now))
  return Math.max(0, (until - stage.startedAt - stage.pausedTotal) / 1000)
}

/**
 * Seconds left: the limit, less the time played and a penalty per wrong try, never below 0. The full limit
 * in the lobby.
 */
export function timeLeft(stage: Stage, now: number, limitSec: number, misses: number, penaltySec: number): number {
  if (stage.phase === 'lobby') return limitSec
  return Math.max(0, limitSec - elapsedPlay(stage, now) - misses * penaltySec)
}

/* ---------- Locks and parts ---------- */

/**
 * The locks of every playing team: the one way to build them, so all screens agree. `teamOrder` is the data
 * file's list of team ids.
 */
export function locksFor(stage: Stage, teamOrder: readonly string[], level: Level, doorWord: string): Record<string, LockGen[]> {
  return makeClassLocks(
    stage.seed,
    teamOrder.filter((t) => Object.hasOwn(stage.teams, t)),
    level,
    doorWord,
  )
}

export const partId = (p: { lock: LockId; part: number }) => `${p.lock}.${p.part}`

/**
 * Who holds each part of one team (part id → player id). `seats` is the team's frozen `stage.seats`,
 * `present` its current members who are here. Parts are dealt round robin to the seats from `offset`, so the
 * parts of one lock go to different people, and a latecomer changes nobody's. A part whose holder is not
 * present goes to whoever present holds fewest (preferring someone without a part of the same lock, then
 * seat order, late joiners last), so a leaver's parts move while everyone else keeps theirs.
 */
export function dealTeam(
  lockParts: readonly { lock: LockId; part: number }[],
  seats: readonly string[],
  present: readonly string[],
  offset = 0,
): Record<string, string> {
  const here = new Set(present)
  const active = [...seats.filter((s) => here.has(s)), ...present.filter((p) => !seats.includes(p)).sort()]
  const out: Record<string, string> = {}
  if (active.length === 0) return out
  const count = new Map(active.map((a) => [a, 0]))
  const orphans: { lock: LockId; part: number }[] = []
  lockParts.forEach((part, i) => {
    const holder = seats.length ? seats[(i + offset) % seats.length] : undefined
    if (holder !== undefined && here.has(holder)) {
      out[partId(part)] = holder
      count.set(holder, count.get(holder)! + 1)
    } else orphans.push(part)
  })
  for (const part of orphans) {
    const sameLock = (a: string) => lockParts.some((p) => p.lock === part.lock && out[partId(p)] === a)
    const best = active.reduce((b, a) => {
      const [ca, cb] = [count.get(a)!, count.get(b)!]
      if (ca !== cb) return ca < cb ? a : b
      if (sameLock(a) !== sameLock(b)) return sameLock(a) ? b : a
      return b
    })
    out[partId(part)] = best
    count.set(best, count.get(best)! + 1)
  }
  return out
}

/**
 * The part ids a player reads: their own, or else those of the present teammate holding the most (ties by
 * seat order), so a latecomer always has something to read. `holders` comes from `dealTeam`.
 */
export function partsSeenBy(
  holders: Record<string, string>,
  present: readonly string[],
  playerId: string,
  seats: readonly string[] = [],
): string[] {
  const held = (id: string) => Object.keys(holders).filter((part) => holders[part] === id)
  const own = held(playerId)
  if (own.length) return own
  const seat = (id: string) => (seats.includes(id) ? seats.indexOf(id) : seats.length)
  const [most] = present
    .filter((id) => id !== playerId)
    .sort((a, b) => held(b).length - held(a).length || seat(a) - seat(b) || (a < b ? -1 : 1))
  return most ? held(most) : []
}

/* ---------- What a team has done ---------- */

/**
 * Whether `by` played for `team` this round, from the start or since a move, and has a `p.<id>`. Pass every
 * player, not only the present ones, or a leaver's locks would close again.
 */
const isMember = (stage: Stage, team: string, by: string, players: readonly Player[]) =>
  (!!stage.seats[team]?.includes(by) || !!stage.teams[team]?.includes(by)) && players.some((p) => p.id === by)

/** The earliest (`at`) value among the keys `<prefix><author>` whose author is a member of `team`. */
function firstByMember(
  state: Record<string, unknown>,
  prefix: string,
  stage: Stage,
  team: string,
  players: readonly Player[],
): (Record<string, unknown> & { by: string; at: number }) | null {
  let first: (Record<string, unknown> & { by: string; at: number }) | null = null
  for (const key in state) {
    if (!key.startsWith(prefix)) continue
    const by = key.slice(prefix.length)
    const v = record(state[key])
    if (!v || v.by !== by || !isMember(stage, team, by, players)) continue
    const at = Number(v.at) || 0
    if (!first || at < first.at || (at === first.at && by < first.by)) first = { ...v, by, at }
  }
  return first
}

/**
 * A time written by a student, held to what the stage says: no less than the time from the start less every
 * pause (what a missing one counts as), no more than the time from the start. A later pause is not part of it.
 */
function playedSec(sec: unknown, at: number, stage: Stage): number {
  const most = Math.max(0, (at - stage.startedAt) / 1000)
  const least = Math.max(0, (at - stage.startedAt - stage.pausedTotal) / 1000)
  return Math.min(most, Math.max(least, typeof sec === 'number' && Number.isFinite(sec) ? sec : 0))
}

/** Each team's open locks this round. */
export function validSolved(state: Record<string, unknown>, stage: Stage, players: readonly Player[]): Solved {
  const out: Solved = {}
  for (const team of Object.keys(stage.teams)) {
    out[team] = {}
    for (const lock of LOCKS) {
      const v = firstByMember(state, solvedKey(stage.n, team, lock, ''), stage, team, players)
      if (v) out[team][lock] = { by: v.by, at: v.at, tries: Number(v.tries) || 0, sec: playedSec(v.sec, v.at, stage) }
    }
  }
  return out
}

/** Hint keys looked at beyond the limit, so keys taken by outsiders do not use up a team's hints. */
const SPARE_HINT_KEYS = 20

/** Each team's hints this round, in order, at most `maxHints` plus what the organizer granted. */
export function validHints(
  state: Record<string, unknown>,
  stage: Stage,
  players: readonly Player[],
  maxHints: number,
): Record<string, (Hint & { k: number })[]> {
  const grant = grantIn(state)
  const out: Record<string, (Hint & { k: number })[]> = {}
  for (const team of Object.keys(stage.teams)) {
    const limit = maxHints + (grant[team] ?? 0)
    out[team] = []
    for (let k = 1; k <= limit + SPARE_HINT_KEYS && out[team].length < limit; k++) {
      const v = record(state[hintKey(stage.n, team, k)])
      if (!v || typeof v.by !== 'string' || !isMember(stage, team, v.by, players)) continue
      out[team].push({ k, by: v.by, at: Number(v.at) || 0, lock: v.lock as LockOrDoor })
    }
  }
  return out
}

/**
 * The key the team's next hint is written to, or null when it has none left. `taken`: keys a teammate just
 * wrote that this state does not show yet (two hints asked at once both pick the same key; the second, refused,
 * tries the next one, and counts the first as used). Accepted risk: an outsider who takes more than
 * SPARE_HINT_KEYS of the team's keys can use up the window looked at, leaving it fewer hints.
 */
export function nextHintKey(
  state: Record<string, unknown>,
  stage: Stage,
  team: string,
  players: readonly Player[],
  maxHints: number,
  taken: readonly string[] = [],
): string | null {
  const used = validHints(state, stage, players, maxHints)[team]
  const limit = maxHints + (grantIn(state)[team] ?? 0)
  const pending = taken.filter((key) => !(key in state))
  if (!used || used.length + pending.length >= limit) return null
  for (let k = 1; k <= limit + SPARE_HINT_KEYS; k++) {
    const key = hintKey(stage.n, team, k)
    if (!(key in state) && !pending.includes(key)) return key
  }
  return null
}

/**
 * The teams that opened the door this round: only with every lock open. The author writes `at` and `sec`, so
 * both are held to what is known: `at` not before the last lock, and `sec` as in `playedSec`.
 */
export function validDone(state: Record<string, unknown>, stage: Stage, players: readonly Player[]): Record<string, Done> {
  const out: Record<string, Done> = {}
  const solved = validSolved(state, stage, players)
  for (const team of Object.keys(stage.teams)) {
    const locks = Object.values(solved[team])
    const v = locks.length === LOCKS.length ? firstByMember(state, doneKey(stage.n, team, ''), stage, team, players) : null
    if (!v) continue
    const at = Math.max(v.at, ...locks.map((l) => l.at))
    out[team] = { by: v.by, at, sec: playedSec(v.sec, at, stage) }
  }
  return out
}

/**
 * Wrong tries this round by everyone who played for `team`, each counted for the team it was made for, so
 * moving a student neither gives a team its time back nor costs the new team the old team's mistakes.
 * A student never moved (no `joins`) counts `miss.count`, which outlives the capped log. A moved one counts
 * the round's wrong tries in the log by `teamAt`; the ones the cap already dropped are the oldest, so they
 * go to the team the oldest logged one was made for (the seat, when none is logged).
 */
export function missesOf(team: string, players: readonly Player[], stage: Stage): number {
  const members = new Set([...(stage.seats[team] ?? []), ...(stage.teams[team] ?? [])])
  const moved = new Set((stage.joins ?? []).map((j) => j.id))
  let total = 0
  for (const p of players) {
    const count = p.miss?.n === stage.n ? p.miss.count : 0
    if (!moved.has(p.id)) {
      if (members.has(p.id)) total += count
      continue
    }
    const wrong = p.tries.filter((t) => t.n === stage.n && !t.ok)
    total += wrong.filter((t) => teamAt(stage, p.id, t.at) === team).length
    const dropped = Math.max(0, count - wrong.length)
    if (dropped && teamAt(stage, p.id, wrong.length ? wrong[0].at - 1 : stage.startedAt) === team) total += dropped
  }
  return total
}

export interface Standing {
  team: string
  /** From 1. */
  position: number
  /** Locks open. */
  open: number
  /** When the last of them was opened. */
  lastAt: number | null
  /** Seconds played when the team got out. */
  doneSec: number | null
}

/** The race: finished teams by seconds played, then by locks open, then by who opened the last one first. */
export function standings(stage: Stage, solved: Solved, done: Record<string, Done>): Standing[] {
  const rows = Object.keys(stage.teams).map((team) => {
    const opened = Object.values(solved[team] ?? {})
    return {
      team,
      open: opened.length,
      lastAt: opened.length ? Math.max(...opened.map((s) => s.at)) : null,
      doneSec: done[team]?.sec ?? null,
    }
  })
  rows.sort(
    (a, b) =>
      (a.doneSec ?? Infinity) - (b.doneSec ?? Infinity) ||
      b.open - a.open ||
      (a.lastAt ?? 0) - (b.lastAt ?? 0) ||
      (a.team < b.team ? -1 : 1),
  )
  // Infinity − Infinity is NaN, which `||` skips like 0, so unfinished teams fall through to the locks.
  return rows.map((r, i) => ({ ...r, position: i + 1 }))
}
