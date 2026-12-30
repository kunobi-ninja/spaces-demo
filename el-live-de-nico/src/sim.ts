/*
 * Bot students, the one engine behind the teacher's simulated class and a student's practice. Pure, no React,
 * seeded, so `node --test` runs a whole class (scripts/el-live-de-nico.test.mjs). It never writes: it answers
 * the ops a room would get, and the caller applies them to a room kept in the page (lib/practice-room.ts).
 *
 * A simulated class is 4 teams of 4 bots, one profile per team: `fast` gets out early, `stuck-on-merch` keeps
 * failing the system of equations, `hint-asker` asks for every hint it has (and one more at the door, which
 * lands only if the teacher grants it), `steady` gets there with a miss on each lock. Two bots never try anything, so the
 * private view and the report have quiet members to show. Every event is planned in seconds of play
 * (`elapsedPlay`), so a pause stops the bots and the teacher's moves and grants change what they do.
 */

import * as c from './classroom.ts'
import { checkLock, type PlayLock } from './custom.ts'
import { LOCKS, checkDoor, hashString, mulberry32, shuffle, type LockId } from './math.ts'
import { triesOn } from './round.ts'

export type Profile = 'fast' | 'stuck-on-merch' | 'hint-asker' | 'steady'
export const PROFILES: readonly Profile[] = ['fast', 'stuck-on-merch', 'hint-asker', 'steady']
export const SIM_TEAMS = 4
export const SIM_PER_TEAM = 4
/** The simulated class's clock runs this much faster on "Rápido". */
export const FAST = 10

export interface SimBot {
  id: string
  name: string
  ch: number
  /** The team picked in the lobby. */
  team: string
  /** Stands around, never tries. */
  quiet: boolean
}

export type SimKind = 'walk' | 'wrong' | 'right' | 'hint' | 'door' | 'emote'

export interface SimEvent {
  /** Seconds of play. */
  at: number
  team: string
  kind: SimKind
  /** Which active member does it: an index into the team's members who try (see `actorOf`). */
  who: number
  lock?: c.LockOrDoor
  spot?: string
  /** A walk of a quiet member. */
  quiet?: boolean
  e?: string
}

/** Where each lock stands in the studio, and the door. */
export type LockSpots = Record<c.LockOrDoor, string>

export interface SimContext {
  bots: readonly SimBot[]
  locks: Record<string, readonly PlayLock[]>
  maxHints: number
  limit: number
  penalty: number
  spots: LockSpots
  /** The word the door takes. */
  doorWord: string
}

export type SimOp = { type: 'set'; key: string; value: unknown }

/** The class: 4 teams of 4 with made-up names, two quiet bots (in the `hint-asker` and `steady` teams). */
export function simClass(names: readonly string[], teamIds: readonly string[]): SimBot[] {
  const teams = teamIds.slice(0, SIM_TEAMS)
  return Array.from({ length: teams.length * SIM_PER_TEAM }, (_, i) => {
    const t = Math.floor(i / SIM_PER_TEAM)
    return {
      id: `sim-${i + 1}`,
      name: names[i] ?? `Bot ${i + 1}`,
      ch: i % 8,
      team: teams[t],
      quiet: i % SIM_PER_TEAM === SIM_PER_TEAM - 1 && (t === 2 || t === 3),
    }
  })
}

/** The lobby: each bot's first `p.<id>`, and the config for 4 teams. */
export function simJoinOp(bot: SimBot, at: number, start: string): SimOp {
  return { type: 'set', key: c.playerKey(bot.id), value: { name: bot.name, ch: bot.ch, team: bot.team, spot: start, tries: [], joined: at } }
}

/** Each team's profile: by its place among the round's teams, in the data file's order. */
export function profileOf(stage: c.Stage, team: string, teamOrder: readonly string[]): Profile {
  const playing = teamOrder.filter((t) => Object.hasOwn(stage.teams, t))
  return PROFILES[Math.max(0, playing.indexOf(team)) % PROFILES.length]
}

/* ---------- The plan ---------- */

/**
 * One team's round, in seconds of play, for a round of `limit` seconds (a 15-minute round is the reference;
 * longer or shorter ones stretch). Same seed, same plan.
 */
export function simPlan(seed: number, team: string, profile: Profile, limit: number, spots: LockSpots): SimEvent[] {
  const rng = mulberry32(hashString(`${seed}:${team}:sim`))
  const k = Math.max(0.2, limit / 900)
  const between = (a: number, b: number) => (a + rng() * (b - a)) * k
  const int = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1))
  const out: SimEvent[] = []
  const add = (ev: Omit<SimEvent, 'team'>) => out.push({ ...ev, team, at: Math.max(1, Math.round(ev.at * 10) / 10) })

  let order = shuffle(rng, LOCKS)
  if (profile === 'stuck-on-merch') order = ['wifi', 'merch', ...order.filter((l) => l !== 'wifi' && l !== 'merch')] as LockId[]

  // Everyone first goes to look at their own data.
  let t = between(3, 8)
  for (let who = 0; who < SIM_PER_TEAM; who++) add({ at: t + who * between(1, 3), kind: 'walk', who, spot: spots[order[who % order.length]] })
  t += between(15, 25)

  const pace: Record<Profile, [number, number]> = { fast: [50, 72], 'stuck-on-merch': [70, 88], 'hint-asker': [80, 105], steady: [92, 115] }
  // The hint-asker asks on the system of equations and on two more; then on the door, which lands only with
  // a hint the teacher granted.
  const hintLocks = new Set<LockId>(profile === 'hint-asker' ? ['merch', ...order.filter((l, i) => l !== 'merch' && i >= 1).slice(0, 2)] : [])
  const stuckAt: number[] = []
  order.forEach((lock, i) => {
    const stuck = profile === 'stuck-on-merch' && lock === 'merch'
    const dur = stuck ? between(220, 250) : between(...pace[profile])
    const start = t
    const solver = i % SIM_PER_TEAM
    add({ at: start, kind: 'walk', who: solver, spot: spots[lock] })
    add({ at: start + between(2, 6), kind: 'walk', who: solver + 1, spot: spots[lock] })
    const wrongs = stuck ? 7 : profile === 'fast' ? int(0, 1) : profile === 'steady' ? 1 : profile === 'hint-asker' ? int(1, 2) : int(0, 1)
    for (let j = 0; j < wrongs; j++) add({ at: start + dur * (0.3 + (0.6 * (j + 1)) / (wrongs + 1)), kind: 'wrong', who: solver + j, lock })
    if (stuck) {
      add({ at: start + dur * 0.55, kind: 'hint', who: solver + 1, lock })
      stuckAt.push(start + dur)
    } else {
      if (hintLocks.has(lock)) add({ at: start + dur * 0.5, kind: 'hint', who: solver + 1, lock })
      add({ at: start + dur, kind: 'right', who: solver, lock })
      add({ at: start + dur + 1, kind: 'emote', who: solver + 1, e: 'e3' })
    }
    t = start + dur + between(3, 8)
  })
  // The team that got stuck goes back to it at the end, with two more misses; it opens it only on the bell.
  if (profile === 'stuck-on-merch') {
    add({ at: t, kind: 'walk', who: 0, spot: spots.merch })
    add({ at: t + between(20, 30), kind: 'wrong', who: 1, lock: 'merch' })
    add({ at: t + between(40, 55), kind: 'wrong', who: 2, lock: 'merch' })
    add({ at: limit * 0.99, kind: 'right', who: 0, lock: 'merch' })
  }
  // The door (the stuck team never gets there).
  if (profile !== 'stuck-on-merch') {
    for (let who = 0; who < SIM_PER_TEAM; who++) add({ at: t + who * between(1, 3), kind: 'walk', who, spot: spots.puerta })
    if (profile === 'steady') add({ at: t + between(15, 25), kind: 'wrong', who: 1, lock: 'puerta' })
    if (profile === 'hint-asker') add({ at: t + between(10, 20), kind: 'hint', who: 2, lock: 'puerta' })
    add({ at: t + between(30, 40), kind: 'door', who: 0, lock: 'puerta' })
  }
  // The quiet ones wander now and then.
  for (let q = between(20, 40); q < limit; q += between(90, 150)) add({ at: q, kind: 'walk', who: 0, quiet: true, spot: spots[LOCKS[int(0, LOCKS.length - 1)]] })
  return out.sort((a, b) => a.at - b.at)
}

/** The plans of every team of the round. */
export function simPlans(stage: c.Stage, teamOrder: readonly string[], limit: number, spots: LockSpots): SimEvent[] {
  return Object.keys(stage.teams)
    .flatMap((team) => simPlan(stage.seed, team, profileOf(stage, team, teamOrder), limit, spots))
    .sort((a, b) => a.at - b.at || (a.team < b.team ? -1 : 1))
}

/** The events of a plan past `from` and up to `to` (seconds of play). */
export const due = (plan: readonly SimEvent[], from: number, to: number): SimEvent[] => plan.filter((e) => e.at > from && e.at <= to)

/* ---------- Answers ---------- */

const decimal = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

/** What a bot types to open the lock. */
export function rightText(lock: PlayLock): string {
  if (lock.custom) return lock.custom[0]
  const v = lock.answer.value
  if (Array.isArray(v)) return v.join(' ')
  for (const text of [decimal(v), String(v)]) if (checkLock(lock, text)) return text
  return String(v)
}

/** A plausible mistake: off by one, a factor of ten, the sign, two symbols swapped. Never right. */
export function wrongText(lock: PlayLock, j: number): string {
  const v = lock.answer.value
  let options: string[]
  if (lock.custom) options = ['no sé', 'ni idea', '42']
  else if (Array.isArray(v)) options = [[v[1], v[0], ...v.slice(2)].join(' '), [...v].reverse().join(' '), [v[0], v[2], v[1], ...v.slice(3)].join(' ')]
  else options = [decimal(v + 1), decimal(v * 10), decimal(-v || 1), decimal(v - 2), decimal(v / 2 + 3), decimal(v + 5)]
  const wrong = options.filter((o) => !checkLock(lock, o))
  return wrong[j % Math.max(1, wrong.length)] ?? '0'
}

/** The door word with two letters swapped (or one dropped): what a hurried team types. Never right. */
export function nearMiss(word: string): string {
  const letters = [...word]
  const i = letters.findIndex((ch, k) => k > 0 && letters[k + 1] !== undefined && ch !== letters[k + 1])
  if (i > 0) [letters[i], letters[i + 1]] = [letters[i + 1], letters[i]]
  const out = letters.join('')
  return checkDoor(word, out) ? word.slice(0, -1) : out
}

/* ---------- The ops of one event ---------- */

type Raw = c.Player & { round?: number }

/** The member who does an event: the team's members who try (all of them when every one is quiet). */
export function actorOf(stage: c.Stage, ev: SimEvent, bots: readonly SimBot[]): string | null {
  const roster = stage.teams[ev.team] ?? []
  const quiet = (id: string) => bots.find((b) => b.id === id)?.quiet ?? false
  const pool = ev.quiet ? roster.filter(quiet) : roster.filter((id) => !quiet(id))
  const list = pool.length || ev.quiet ? pool : roster
  return list.length ? list[ev.who % list.length] : null
}

/**
 * What one event writes now, read from `state`: nothing for a lock already open, a team out or out of time,
 * a hint already asked for that lock or none left, the door before the six locks.
 */
export function simOps(state: Record<string, unknown>, stage: c.Stage, ev: SimEvent, now: number, ctx: SimContext): SimOp[] {
  if (stage.phase !== 'play' || now < stage.startedAt) return []
  const id = actorOf(stage, ev, ctx.bots)
  const raw = id ? (state[c.playerKey(id)] as Raw | undefined) : undefined
  if (!id || !raw) return []
  const everyone = c.playersIn(state)
  const solved = c.validSolved(state, stage, everyone)[ev.team] ?? {}
  const done = c.validDone(state, stage, everyone)[ev.team]
  const left = c.timeLeft(stage, now, ctx.limit, c.missesOf(ev.team, everyone, stage), ctx.penalty)
  if (done || left <= 0) return []
  const set = (value: unknown, key = c.playerKey(id)): SimOp => ({ type: 'set', key, value })
  const player: c.Player = { ...raw, id, tries: Array.isArray(raw.tries) ? raw.tries : [] }
  const strip = ({ id: _id, ...v }: c.Player & { round?: number }) => v
  const locks = ctx.locks[ev.team] ?? []

  if (ev.kind === 'walk') return raw.spot === ev.spot && raw.round === stage.n ? [] : [set({ ...strip(player), spot: ev.spot, round: stage.n })]
  if (ev.kind === 'emote') return [set({ ...strip(player), emote: { e: ev.e ?? 'e3', at: now } })]
  const lock = ev.lock
  if (!lock) return []
  const spot = { spot: ctx.spots[lock], round: stage.n }

  if (ev.kind === 'hint') {
    if (lock !== 'puerta' && solved[lock]) return []
    if ((c.validHints(state, stage, everyone, ctx.maxHints)[ev.team] ?? []).some((h) => h.lock === lock)) return []
    const key = c.nextHintKey(state, stage, ev.team, everyone, ctx.maxHints)
    return key ? [set({ by: id, at: now, lock }, key)] : []
  }

  if (lock === 'puerta') {
    if (Object.keys(solved).length < LOCKS.length) return []
    if (ev.kind === 'wrong') return [set({ ...strip(c.addAttempt(player, { n: stage.n, lock, answer: nearMiss(ctx.doorWord), ok: false, at: now })), ...spot })]
    if (!checkDoor(ctx.doorWord, ctx.doorWord)) return []
    const after = c.addAttempt(player, { n: stage.n, lock, answer: ctx.doorWord, ok: true, at: now })
    return [set({ ...strip(after), ...spot }), set({ by: id, at: now, sec: c.elapsedPlay(stage, now) }, c.doneKey(stage.n, ev.team, id))]
  }

  const gen = locks.find((l) => l.lock === lock)
  if (!gen || solved[lock]) return []
  if (ev.kind === 'wrong') {
    const tried = everyone.filter((p) => (stage.teams[ev.team] ?? []).includes(p.id)).flatMap((p) => p.tries).filter((x) => x.n === stage.n && x.lock === lock).length
    return [set({ ...strip(c.addAttempt(player, { n: stage.n, lock, answer: wrongText(gen, tried), ok: false, at: now })), ...spot })]
  }
  const text = rightText(gen)
  const tries = triesOn(player, stage.n, lock) + 1
  const after = c.addAttempt(player, { n: stage.n, lock, answer: text, ok: true, at: now })
  return [set({ ...strip(after), ...spot }), set({ by: id, at: now, tries, sec: c.elapsedPlay(stage, now) }, c.solvedKey(stage.n, ev.team, lock, id))]
}

/* ---------- Practice: teammates who walk along ---------- */

/**
 * A student's practice: now and then one bot teammate walks, mostly to where the student is (as a teammate
 * comes to look), sometimes elsewhere, sometimes reacts. One op at most, null for nothing.
 */
export function practiceStep(state: Record<string, unknown>, stage: c.Stage | null, botIds: readonly string[], mySpot: string, places: readonly string[], rng: () => number, now: number): SimOp | null {
  if (!stage || stage.phase !== 'play' || !botIds.length) return null
  const id = botIds[Math.floor(rng() * botIds.length)]
  const raw = state[c.playerKey(id)] as Raw | undefined
  if (!raw) return null
  const r = rng()
  if (r < 0.15) return { type: 'set', key: c.playerKey(id), value: { ...raw, emote: { e: `e${Math.floor(rng() * 6)}`, at: now } } }
  const spot = r < 0.6 && places.includes(mySpot) ? mySpot : places[Math.floor(rng() * places.length)]
  if (!spot || (raw.spot === spot && raw.round === stage.n)) return null
  return { type: 'set', key: c.playerKey(id), value: { ...raw, spot, round: stage.n } }
}

/* ---------- The simulated clock ---------- */

export interface SimClock {
  /** Real time and simulated time when the speed last changed. */
  real: number
  sim: number
  speed: number
}

export const simNow = (clock: SimClock, real: number): number => clock.sim + (real - clock.real) * clock.speed
/**
 * The simulated time at `real`, counting at most `maxGap` real ms since the engine's last tick (`last`): when
 * timers stall (a hidden tab, a busy device) the class waits instead of jumping minutes ahead at x10.
 */
export const simAt = (clock: SimClock, last: number, real: number, maxGap: number): number => simNow(clock, Math.min(real, last + maxGap))
/** The clock at a tick after a stall: the time lost is skipped, so `simNow` goes on from where the class was. */
export const afterGap = (clock: SimClock, last: number, real: number, maxGap: number): SimClock =>
  real - last <= maxGap ? clock : { real, sim: simNow(clock, last + maxGap), speed: clock.speed }
/** The clock at a new speed, without a jump. */
export const withSpeed = (clock: SimClock, speed: number, real: number): SimClock => ({ real, sim: simNow(clock, real), speed })
