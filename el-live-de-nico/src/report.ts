/*
 * The teacher's report of one round of "El live de Nico", made from the room's flat map. Pure, no I/O. It
 * reads solves, hints and finishes only through the valid* readers, so forged entries never reach it. It does
 * not grade. Attempts come from each student's own log, which keeps at most MAX_TRIES: for someone who tried
 * more than that, the counts are of what the log still holds.
 */

import { LEVELS, LOCKS, type Level, type LockId } from './math.ts'
import { cleanName, configIn, finalTeam, playedWith, teamAt, validDone, validHints, validSolved, type Player, type Stage } from './classroom.ts'

export interface TopicRow {
  lock: LockId
  /** Teams that opened it. */
  opened: number
  /** Teams playing. */
  teams: number
  /** Median of the tries each team that opened it needed, 0 if none did. */
  medianTries: number
  /** Median seconds played when it was opened, null if none did. */
  medianSec: number | null
  /** Hints asked for it. */
  hints: number
  /** Teams that asked at least one. */
  hintTeams: number
}

export interface StudentRow {
  id: string
  name: string
  team: string
  /** Topics they gave a right answer to. */
  correctBy: LockId[]
  triesBy: Partial<Record<LockId, number>>
  hints: number
  /** Locks they held a part of. */
  heldParts: LockId[]
  /** Of those, the ones their team opened. */
  heldUsed: LockId[]
}

export interface TeamRow {
  team: string
  members: number
  /** Locks open. */
  locks: number
  doneSec: number | null
  /** 0..1, 1 = attempts evenly spread, see `spreadOf`. */
  spread: number
  /** Member ids with no attempts. */
  silent: string[]
  /** Members who tried each lock, only the locks somebody tried. */
  perLockPeople: Partial<Record<LockId, number>>
}

export interface Report {
  /** When the round ended, or started if it has not. */
  at: number
  level: Level
  minutes: number
  topics: TopicRow[]
  students: StudentRow[]
  teams: TeamRow[]
}

/** Hints a team has before the organizer grants more, unless the caller says otherwise. */
const MAX_HINTS = 3
const DEFAULT_LEVEL: Level = 'medio'
const DEFAULT_MINUTES = 15

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * How evenly a team's attempts are spread: 1 minus the Gini coefficient of the attempts per member, scaled so
 * that one member doing everything is 0 and equal counts are 1. No attempts is 0; a team of one who tried is 1.
 */
export function spreadOf(counts: readonly number[]): number {
  const total = counts.reduce((sum, c) => sum + c, 0)
  if (!total) return 0
  if (counts.length === 1) return 1
  let differences = 0
  for (const a of counts) for (const b of counts) differences += Math.abs(a - b)
  // The Gini is differences / (2 n total), and its highest value (n − 1) / n.
  return Math.round((1 - differences / (2 * (counts.length - 1) * total)) * 100) / 100
}

/**
 * `players` are all of them, not only the present ones. `holders` is `dealTeam`'s result for each team. Each
 * student counts once, in the team they ended in (`finalTeam`), with all their attempts (spread, silent); who
 * tried each lock (`perLockPeople`) goes by the team each attempt was made for (`teamAt`), so a moved
 * student's tries stay where they happened. The teams' members add up to the students.
 */
export function buildReport(
  state: Record<string, unknown>,
  stage: Stage,
  players: readonly Player[],
  holders: Record<string, Record<string, string>>,
  maxHints = MAX_HINTS,
): Report {
  // The round's own level and minutes: the config may already be set for the next round.
  const played = playedWith(stage, configIn(state))
  const teamIds = Object.keys(stage.teams)
  const solved = validSolved(state, stage, players)
  const hints = Object.values(validHints(state, stage, players, maxHints))
  const done = validDone(state, stage, players)
  const tries = new Map(players.map((p) => [p.id, p.tries.filter((t) => t.n === stage.n)]))

  const topics = LOCKS.map((lock): TopicRow => {
    const solves = teamIds.flatMap((team) => solved[team][lock] ?? [])
    const asked = hints.map((team) => team.filter((h) => h.lock === lock).length)
    return {
      lock,
      opened: solves.length,
      teams: teamIds.length,
      // `tries` is written by the solver: at least the one that opened it.
      medianTries: solves.length ? median(solves.map((s) => Math.min(999, Math.max(1, Math.round(s.tries))))) : 0,
      medianSec: solves.length ? Math.round(median(solves.map((s) => s.sec))) : null,
      hints: asked.reduce((sum, k) => sum + k, 0),
      hintTeams: asked.filter(Boolean).length,
    }
  })

  const ended = new Map(players.flatMap((p) => {
    const t = finalTeam(stage, p.id)
    return t && teamIds.includes(t) ? [[p.id, t] as const] : []
  }))
  const teams = teamIds.map((team): TeamRow => {
    const here = players.filter((p) => ended.get(p.id) === team)
    const counts = here.map((p) => tries.get(p.id)!.length)
    const perLockPeople: TeamRow['perLockPeople'] = {}
    for (const lock of LOCKS) {
      const people = players.filter((p) => tries.get(p.id)!.some((t) => t.lock === lock && teamAt(stage, p.id, t.at) === team)).length
      if (people) perLockPeople[lock] = people
    }
    return {
      team,
      members: here.length,
      locks: Object.keys(solved[team]).length,
      doneSec: done[team] ? Math.round(done[team].sec) : null,
      spread: spreadOf(counts),
      silent: here.filter((_, i) => !counts[i]).map((p) => p.id),
      perLockPeople,
    }
  })

  const students = players.flatMap((p): StudentRow[] => {
    const team = ended.get(p.id)
    if (!team) return []
    const own = tries.get(p.id)!
    const triesBy: StudentRow['triesBy'] = {}
    for (const lock of LOCKS) {
      const count = own.filter((t) => t.lock === lock).length
      if (count) triesBy[lock] = count
    }
    const held = Object.entries(holders).flatMap(([t, parts]) =>
      LOCKS.filter((lock) => Object.entries(parts).some(([part, id]) => id === p.id && part.startsWith(`${lock}.`))).map((lock) => ({
        lock,
        used: !!solved[t]?.[lock],
      })),
    )
    return [
      {
        id: p.id,
        name: cleanName(p.name),
        team,
        // A full log drops right answers first; the solves they signed still say so.
        correctBy: LOCKS.filter((lock) => own.some((t) => t.ok && t.lock === lock) || teamIds.some((t) => solved[t][lock]?.by === p.id)),
        triesBy,
        hints: hints.flat().filter((h) => h.by === p.id).length,
        heldParts: LOCKS.filter((lock) => held.some((h) => h.lock === lock)),
        heldUsed: LOCKS.filter((lock) => held.some((h) => h.lock === lock && h.used)),
      },
    ]
  })

  return {
    at: stage.endedAt ?? stage.startedAt,
    level: played.level ?? DEFAULT_LEVEL,
    minutes: played.minutes ?? DEFAULT_MINUTES,
    topics,
    students,
    teams,
  }
}

/** The topics some team needed a hint for, the most teams first, then the most hints, then the most tries. */
export function struggles(report: Report): { lock: LockId; teamsNeedingHint: number; of: number }[] {
  return report.topics
    .filter((t) => t.hintTeams > 0)
    .sort((a, b) => b.hintTeams - a.hintTeams || b.hints - a.hints || b.medianTries - a.medianTries)
    .map((t) => ({ lock: t.lock, teamsNeedingHint: t.hintTeams, of: t.teams }))
}

/* ---------- The saved form ---------- */

/*
 * A full class written with field names is about twice the 8 KB an op can carry, so what is saved is this:
 * rows as tuples, lock sets as bits in LOCKS order, students and teams referred to by position.
 */

export interface PackedReport {
  v: 1
  at: number
  level: Level
  minutes: number
  /** In LOCKS order: opened, teams, medianTries, medianSec, hints, hintTeams. */
  topics: [number, number, number, number | null, number, number][]
  /** id, name, team index, correctBy, triesBy, hints, heldParts, heldUsed. */
  students: [string, string, number, number, number[], number, number, number][]
  /** team, members, locks, doneSec, spread, silent student indexes, perLockPeople. */
  teams: [string, number, number, number | null, number, number[], number[]][]
}

const toBits = (locks: readonly LockId[]) => locks.reduce((bits, lock) => bits | (1 << LOCKS.indexOf(lock)), 0)
const fromBits = (bits: number) => LOCKS.filter((_, i) => bits & (1 << i))
const toCounts = (by: Partial<Record<LockId, number>>) => LOCKS.map((lock) => by[lock] ?? 0)
const fromCounts = (counts: readonly number[]): Partial<Record<LockId, number>> =>
  Object.fromEntries(LOCKS.flatMap((lock, i) => (counts[i] ? [[lock, counts[i]]] : [])))

export function packReport(report: Report): PackedReport {
  const teamAt = new Map(report.teams.map((t, i) => [t.team, i]))
  const studentAt = new Map(report.students.map((s, i) => [s.id, i]))
  return {
    v: 1,
    at: report.at,
    level: report.level,
    minutes: report.minutes,
    topics: report.topics.map((t) => [t.opened, t.teams, t.medianTries, t.medianSec, t.hints, t.hintTeams]),
    students: report.students.map((s) => [
      s.id,
      s.name,
      teamAt.get(s.team)!,
      toBits(s.correctBy),
      toCounts(s.triesBy),
      s.hints,
      toBits(s.heldParts),
      toBits(s.heldUsed),
    ]),
    teams: report.teams.map((t) => [
      t.team,
      t.members,
      t.locks,
      t.doneSec,
      t.spread,
      t.silent.map((id) => studentAt.get(id)!),
      toCounts(t.perLockPeople),
    ]),
  }
}

function unpack(packed: PackedReport): Report {
  return {
    at: packed.at,
    level: packed.level,
    minutes: packed.minutes,
    topics: packed.topics.map(([opened, teams, medianTries, medianSec, hints, hintTeams], i) => ({
      lock: LOCKS[i],
      opened,
      teams,
      medianTries,
      medianSec,
      hints,
      hintTeams,
    })),
    students: packed.students.map(([id, name, team, correct, triesBy, hints, held, used]) => ({
      id,
      name,
      team: packed.teams[team][0],
      correctBy: fromBits(correct),
      triesBy: fromCounts(triesBy),
      hints,
      heldParts: fromBits(held),
      heldUsed: fromBits(used),
    })),
    teams: packed.teams.map(([team, members, locks, doneSec, spread, silent, people]) => ({
      team,
      members,
      locks,
      doneSec,
      spread,
      silent: silent.map((i) => packed.students[i][0]),
      perLockPeople: fromCounts(people),
    })),
  }
}

const isCount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
/** A time `new Date` can show: up to 8.64e15 ms, the largest a Date holds. */
const isDate = (v: unknown) => isCount(v) && (v as number) <= 8.64e15
const isText = (v: unknown) => typeof v === 'string'
const isTimeOrNull = (v: unknown) => v === null || isCount(v)
const isIndex = (length: number) => (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < length
const isList = (v: unknown, item: (x: unknown) => boolean) => Array.isArray(v) && v.every(item)
const isCounts = (v: unknown) => isList(v, isCount) && (v as unknown[]).length === LOCKS.length
const isBits = isIndex(1 << LOCKS.length)
const isTuple = (v: unknown, shape: ((x: unknown) => boolean)[]) =>
  Array.isArray(v) && v.length === shape.length && shape.every((is, i) => is(v[i]))

function isPacked(value: unknown): value is PackedReport {
  if (!value || typeof value !== 'object') return false
  const { v, at, level, minutes, topics, students, teams } = value as Record<string, unknown>
  if (v !== 1 || !isDate(at) || !LEVELS.includes(level as Level) || !isCount(minutes)) return false
  if (!Array.isArray(topics) || !Array.isArray(students) || !Array.isArray(teams)) return false
  return (
    topics.length === LOCKS.length &&
    topics.every((t) => isTuple(t, [isCount, isCount, isCount, isTimeOrNull, isCount, isCount])) &&
    students.every((s) => isTuple(s, [isText, isText, isIndex(teams.length), isBits, isCounts, isCount, isBits, isBits])) &&
    teams.every((t) => isTuple(t, [isText, isCount, isCount, isTimeOrNull, isCount, (x) => isList(x, isIndex(students.length)), isCounts]))
  )
}

/** The report in a stored value, or null when it is not one this version wrote. */
export function unpackReport(value: unknown): Report | null {
  return isPacked(value) ? unpack(value) : null
}

/** UTF-8 bytes of the JSON; what has to fit in one op is `reportSize(packReport(report))`. */
export const reportSize = (report: Report | PackedReport): number => new TextEncoder().encode(JSON.stringify(report)).length
