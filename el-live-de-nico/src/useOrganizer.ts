import * as React from 'react'
import * as c from './classroom.ts'
import { COUNTDOWN_MS, defaultTeamCount, minTeams, teamTimeLeft } from './round.ts'
import { lobbyChoices } from './teacher.ts'
import type { Session } from './Game'
import type { LiveData } from './types'

/*
 * Everything the teacher's windows write: `config`, `moves`, `grant` and `stage`, each set with the revision
 * the window saw (`baseRevision`). When another organizer window got there first the room answers `stale`:
 * the write is worked out again from the newer state and sent again (after a short random wait), or dropped
 * when it no longer applies (the round is already paused, the latecomer already placed). The revision is the
 * whole room's, so in a busy class a student's walk is enough to make a write stale, and with a few hundred
 * milliseconds to the room and back, a class tapping about once a second each makes almost every guarded write
 * stale. So after GUARDED stale answers the write waits until this window has seen the room's revision the
 * answer gave, works itself out from that state and goes without `baseRevision`. Students cannot write these
 * keys, so what it could overwrite is only another organizer window's write of the same key in that last
 * moment; the transitions are worked out from the state seen (pausing a paused round is nothing), so the worst
 * is a teacher pressing again. It goes unguarded only once this window has seen that revision: when it has
 * not arrived in time, the write stays guarded and, out of tries, fails (the teacher sees "No llegó").
 *
 * Every write of this window, a button's or one nobody presses, goes through one queue: each is worked out
 * only once the one before it is in the room state this window sees. So a latecomer's placement worked out
 * from a playing round never lands after this window's Pausar, nor a pause after its own auto-end.
 * Any organizer window may act.
 *
 * It also runs the things nobody presses: a student who arrives mid-round joins the team with fewest people
 * here, the round ends once every team is out or out of time, and a window that turned organizer mid-round
 * leaves its team. Only one organizer window runs the first two: the room's `lead` (see `leaderOf`). The
 * window a teacher acts in (start, pause, resume, end, a move, +1 pista) becomes the lead in the queue turn
 * right after the action, so the active teacher always leads. While a round runs the lead beats every LEAD_BEAT_MS; when no
 * beat came for LEAD_STALE_MS, any organizer window claims it with a guarded write, so one claim wins and
 * the rest, worked out again from the state, see a fresh lead and back off. So two windows never race the
 * same automatic write; what remains is a teacher's press in another window in the moment one is sent.
 */

type Make = (st: Record<string, unknown>) => { key: string; value: unknown } | null
export type WriteResult = 'ok' | 'noop' | 'failed'

const SAVED = new Set(['applied', 'duplicate'])
const STALE_WAIT_MS = 2000
/** Tries of one write, in all; the first GUARDED carry `baseRevision`. */
const ATTEMPTS = 5
const GUARDED = 2
const jitter = () => new Promise((r) => setTimeout(r, 50 + Math.random() * 200))

/**
 * This window's lead id, `<actor>#<window>`: the window part is random, kept in sessionStorage so a reload of
 * the tab keeps the lead (a tab where storage is off gets a new one each load).
 */
const WINDOW_KEY = 'el-live-de-nico:window'
function windowId(): string {
  const fresh = Math.random().toString(36).slice(2, 10)
  try {
    const kept = sessionStorage.getItem(WINDOW_KEY)
    if (kept) return kept
    sessionStorage.setItem(WINDOW_KEY, fresh)
  } catch {}
  return fresh
}

const running = (s: c.Stage | null): s is c.Stage => !!s && (s.phase === 'play' || s.phase === 'paused')

interface Input {
  data: LiveData
  room: Session
  /** The organizer's own id: never a student. */
  me: string | undefined
  present: string[] | null
  roomNow: () => number
  limit: number
  penalty: number
}

export function useOrganizer({ data, room, me, present, roomNow, limit, penalty }: Input) {
  const [win] = React.useState(windowId)
  const leadId = me ? `${me}#${win}` : undefined
  const live = React.useRef({ st: {} as Record<string, unknown>, revision: 0, present, me, leadId })
  live.current = { st: (room.state ?? {}) as Record<string, unknown>, revision: room.revision ?? 0, present, me, leadId }
  const teamIds = data.teams.map((t) => t.id)

  /** The students in this state: those here with a name, the organizer left out. */
  const studentsIn = (st: Record<string, unknown>) => c.playersIn(st, live.current.present).filter((p) => p.id !== live.current.me)
  const configOf = (st: Record<string, unknown>): c.Config =>
    c.configIn(st) ?? { level: data.level, minutes: data.minutes, teamCount: defaultTeamCount(studentsIn(st).length, teamIds.length) }
  /** The teams a start would make now. */
  const proposalOf = (st: Record<string, unknown>) => {
    const stage = c.stageIn(st)
    const choices = lobbyChoices(studentsIn(st), c.movesIn(st), stage?.phase === 'end' ? stage : null)
    // The count the setup shows: a 1 kept from a smaller class is 2 once there are 6 or more.
    return c.proposeTeams(choices, Math.max(minTeams(choices.length), configOf(st).teamCount), teamIds)
  }

  /** True once this window has seen a revision past `revision`; false after STALE_WAIT_MS without it. */
  const newer = (revision: number) =>
    new Promise<boolean>((resolve) => {
      const until = Date.now() + STALE_WAIT_MS
      const t = setInterval(() => {
        const seen = live.current.revision > revision
        if (seen || Date.now() > until) {
          clearInterval(t)
          resolve(seen)
        }
      }, 40)
    })

  const send = async (make: Make, guardedOnly: boolean): Promise<WriteResult> => {
    let caughtUp = false
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const { st, revision } = live.current
      const op = make(st)
      if (!op) return attempt ? 'ok' : 'noop'
      const guarded = guardedOnly || attempt < GUARDED || !caughtUp
      const res = (await room.apply?.({ type: 'set', ...op }, guarded ? { baseRevision: revision } : {}).catch(() => null)) as { status: string; revision?: number } | null | undefined
      if (res && SAVED.has(res.status)) {
        // The next write of the queue is worked out from a state with this one in it.
        if (res.status === 'applied') await newer(typeof res.revision === 'number' ? res.revision - 1 : revision)
        return 'ok'
      }
      if (res?.status !== 'stale') return 'failed'
      // Catch up with what the room had when it answered, then work the write out again.
      caughtUp = await newer(Math.max(revision, (res.revision ?? revision + 1) - 1))
      await jitter()
    }
    return 'failed'
  }
  // One queue for every write of this window.
  const queue = React.useRef<Promise<unknown>>(Promise.resolve())
  /**
   * `lead`: a teacher's action; this window becomes the lead right after it, in the next turn of the queue
   * (queued at once, so nothing gets between). The action answers without waiting for that write, so the
   * buttons are free again as soon as the action itself has landed.
   */
  const write = (make: Make, opts: { lead?: boolean; guardedOnly?: boolean } = {}): Promise<WriteResult> => {
    const run = queue.current.then(() => send(make, !!opts.guardedOnly))
    const after = opts.lead ? run.then((out) => (out === 'failed' ? out : send(takeLead, false))) : run
    queue.current = after.catch(() => undefined)
    return run
  }
  /** This window as the lead (nothing when it already is). */
  const takeLead: Make = (s) => {
    const id = live.current.leadId
    return id && c.leadIn(s)?.id !== id ? { key: 'lead', value: { id, at: roomNow() } } : null
  }

  // One action at a time per window: a double tap never sends two.
  const busyRef = React.useRef(false)
  const [busy, setBusy] = React.useState(false)
  const [failed, setFailed] = React.useState(0)
  const act = async (fn: () => Promise<WriteResult[] | WriteResult>) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const out = [await fn()].flat()
      if (out.includes('failed')) setFailed(Date.now())
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const stageChange = (next: (s: c.Stage, now: number) => c.Stage): Make => (st) => {
    const s = c.stageIn(st)
    if (!s) return null
    const value = next(s, roomNow())
    return value === s ? null : { key: 'stage', value }
  }

  const setConfig = (patch: Partial<c.Config>) =>
    act(() =>
      write((st) => {
        if (running(c.stageIn(st))) return null
        const now = configOf(st)
        const value = { ...now, ...patch }
        return JSON.stringify(value) === JSON.stringify(c.configIn(st)) ? null : { key: 'config', value }
      }),
    )

  const start = () =>
    act(async () => {
      const seed = Math.floor(Math.random() * 2 ** 32) >>> 0
      const out: WriteResult[] = []
      const { st } = live.current
      if (running(c.stageIn(st)) || !Object.keys(proposalOf(st).teams).length) return 'noop'
      // The level and minutes the round is played with go first: the report reads them.
      if (!c.configIn(st)) out.push(await write((s) => (c.configIn(s) ? null : { key: 'config', value: configOf(s) })))
      // Extra hints are for one round.
      out.push(await write((s) => (!running(c.stageIn(s)) && Object.keys(c.grantIn(s)).length ? { key: 'grant', value: {} } : null)))
      const started = await write((s) => {
        const stage = c.stageIn(s)
        const { teams } = proposalOf(s)
        if (running(stage) || !Object.keys(teams).length) return null
        const { level, minutes } = configOf(s)
        return { key: 'stage', value: c.startStage(stage, teams, seed, roomNow() + COUNTDOWN_MS, { level, minutes }) }
      }, { lead: true })
      out.push(started)
      // The teacher's moves are in the round's teams now; the next round starts from those teams.
      if (started === 'ok') out.push(await write((s) => (Object.keys(c.movesIn(s)).length ? { key: 'moves', value: {} } : null)))
      return out
    })

  const pause = () => act(() => write(stageChange(c.pauseStage), { lead: true }))
  const resume = () => act(() => write(stageChange(c.resumeStage), { lead: true }))
  const end = () => act(() => write(stageChange(c.endStage), { lead: true }))

  const grant = (team: string) =>
    act(() =>
      write((st) => {
        const s = c.stageIn(st)
        if (!running(s) || !Object.hasOwn(s.teams, team)) return null
        const g = c.grantIn(st)
        return { key: 'grant', value: { ...g, [team]: (g[team] ?? 0) + 1 } }
      }, { lead: true }),
    )

  /** In the lobby a move is written in `moves`; during a round, in the stage's teams (seats stay). */
  const move = (id: string, team: string) =>
    act(() =>
      write((st) => {
        const s = c.stageIn(st)
        if (running(s)) {
          const next = c.moveInStage(s, id, team, roomNow())
          return next === s ? null : { key: 'stage', value: next }
        }
        const m = c.movesIn(st)
        return m[id] === team ? null : { key: 'moves', value: { ...m, [id]: team } }
      }, { lead: true }),
    )

  /* ---------- What nobody presses ---------- */

  const st = live.current.st
  const stage = c.stageIn(st)

  // Latecomers join the team with fewest people here, all at once, in one stage write.
  const latecomers = (s: Record<string, unknown>) => {
    const stg = c.stageIn(s)
    if (!running(stg)) return null
    const placed = new Set(Object.values(stg.teams).flat())
    const late = studentsIn(s).filter((pl) => !placed.has(pl.id))
    if (!late.length) return null
    const here = new Set(studentsIn(s).map((pl) => pl.id))
    const teams = Object.fromEntries(Object.entries(stg.teams).map(([t, ids]) => [t, [...ids]]))
    const joins: c.Join[] = []
    for (const pl of late) {
      const byTeam = Object.fromEntries(Object.entries(teams).map(([t, ids]) => [t, ids.filter((id) => here.has(id))]))
      const team = c.latecomerTeam({ ...stg, teams }, byTeam)
      if (!team) continue
      teams[team].push(pl.id)
      joins.push({ id: pl.id, team, at: roomNow() })
    }
    return { key: 'stage', value: c.withJoins({ ...stg, teams }, joins) }
  }
  // One background write at a time: while one is on its way (and retrying), new revisions do not fire more.
  const background = React.useRef(false)
  const inBackground = (make: Make, opts: { guardedOnly?: boolean } = {}) => {
    if (background.current) return
    background.current = true
    void write(make, opts).finally(() => {
      background.current = false
    })
  }
  // The window that runs the automatic writes is the room's lead. While a round runs the lead beats, and with
  // no lead heard from for a while this window claims it (guarded only: one claim wins, the rest back off).
  const lead = c.leadIn(st)
  const role = running(stage) ? c.leaderOf(lead, leadId, roomNow()) : 'follow'
  const leads = role === 'lead'
  const claim: Make = (s) => {
    const id = live.current.leadId
    return id && running(c.stageIn(s)) && c.leaderOf(c.leadIn(s), id, roomNow()) === 'claim' ? { key: 'lead', value: { id, at: roomNow() } } : null
  }
  const beat: Make = (s) => {
    const id = live.current.leadId
    const l = c.leadIn(s)
    return id && l?.id === id && running(c.stageIn(s)) && roomNow() - l.at >= c.LEAD_BEAT_MS ? { key: 'lead', value: { id, at: roomNow() } } : null
  }
  const beatDue = leads && !!lead && roomNow() - lead.at >= c.LEAD_BEAT_MS
  React.useEffect(() => {
    if (role === 'claim') inBackground(claim, { guardedOnly: true })
    else if (beatDue) inBackground(beat)
  })
  const hasLate = leads && running(stage) && studentsIn(st).some((pl) => !Object.values(stage.teams).flat().includes(pl.id))
  React.useEffect(() => {
    if (hasLate) inBackground(latecomers)
  })

  // A student who unlocked the organizer role mid-round leaves their team: they are not dealt parts any more.
  const leave = (s: Record<string, unknown>) => {
    const stg = c.stageIn(s)
    const id = live.current.me
    if (!running(stg) || !id) return null
    const next = c.removeFromStage(stg, id)
    return next === stg ? null : { key: 'stage', value: next }
  }
  const inTeam = running(stage) && !!me && Object.values(stage.teams).some((ids) => ids.includes(me))
  React.useEffect(() => {
    if (inTeam) inBackground(leave)
  })

  // The round ends once every team is out or out of time.
  const allOut = (s: Record<string, unknown>) => {
    const stg = c.stageIn(s)
    const now = roomNow()
    if (!stg || stg.phase !== 'play' || now <= stg.startedAt) return false
    const everyone = c.playersIn(s)
    const done = c.validDone(s, stg, everyone)
    return Object.keys(stg.teams).every((t) => done[t] || teamTimeLeft(stg, t, everyone, now, limit, penalty) <= 0)
  }
  const shouldEnd = leads && allOut(st)
  React.useEffect(() => {
    if (shouldEnd) inBackground((s) => (allOut(s) ? stageChange(c.endStage)(s) : null))
  })

  return { busy, failed, config: configOf(st), proposal: proposalOf(st), setConfig, start, pause, resume, end, grant, move }
}
