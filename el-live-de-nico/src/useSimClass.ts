import * as React from 'react'
import { usePracticeRoom, YOU } from '../../lib/practice-room'
import * as c from './classroom.ts'
import { roundLocks, roundRules } from './round.ts'
import { FAST, SIM_TEAMS, afterGap, due, simAt, simClass, simJoinOp, simOps, simPlans, withSpeed, type LockSpots, type SimClock, type SimContext, type SimEvent } from './sim.ts'
import { START } from './Studio'
import { LOCK_SPOT } from './Hud'
import type { LiveData } from './types'

/*
 * The teacher's simulated class: 16 bot students in a room kept in this page (lib/practice-room.ts), with a
 * clock of its own that runs at normal speed or ten times faster. Nothing reaches the real room or the
 * informes store. The bots join one by one, then wait for the teacher's "Empezar"; during the round they play
 * the plan of sim.ts against what the room holds, so the teacher's pause, grants, moves and end act on them.
 */

/** Where each lock stands in the studio, and the door. */
export const LOCK_SPOTS: LockSpots = { ...LOCK_SPOT, puerta: 'puerta' }

const JOIN_GAP_MS = 180
const TICK_MS = 200
/** Real time that counts between two ticks at most: past it, the simulated class waits. */
const MAX_GAP_MS = 1000

export function useSimClass(data: LiveData) {
  // The class is made once; the timers below read the latest data through `live`.
  const [bots] = React.useState(() => simClass(data.bots, data.teams.map((t) => t.id)))
  const room = usePracticeRoom(bots)
  const [speed, setSpeedState] = React.useState(FAST)
  const clock = React.useRef<SimClock | null>(null)
  if (!clock.current) clock.current = { real: Date.now(), sim: Date.now(), speed: FAST }
  const lastTick = React.useRef(Date.now())
  const now = React.useCallback(() => simAt(clock.current!, lastTick.current, Date.now(), MAX_GAP_MS), [])
  const setSpeed = (next: number) => {
    clock.current = withSpeed(afterGap(clock.current!, lastTick.current, Date.now(), MAX_GAP_MS), next, Date.now())
    lastTick.current = Date.now()
    setSpeedState(next)
  }

  const live = React.useRef({ room, data })
  live.current = { room, data }

  // The class comes in, one by one, and the setup offers 4 teams.
  React.useEffect(() => {
    const { data: d, room: r } = live.current
    void r.apply({ type: 'set', key: 'config', value: { level: d.level, minutes: d.minutes, teamCount: SIM_TEAMS } })
    const timers = bots.map((b, i) => setTimeout(() => void live.current.room.apply(simJoinOp(b, now(), START)), JOIN_GAP_MS * (i + 1)))
    return () => timers.forEach(clearTimeout)
  }, [bots, now])

  // The round: the plan of each team, played as the simulated clock runs.
  const run = React.useRef<{ key: string; plan: SimEvent[]; at: number; ctx: SimContext } | null>(null)
  React.useEffect(() => {
    const t = setInterval(() => {
      clock.current = afterGap(clock.current!, lastTick.current, Date.now(), MAX_GAP_MS)
      lastTick.current = Date.now()
      const { room: r, data: d } = live.current
      let st = r.state
      const stage = c.stageIn(st)
      if (!stage || stage.phase === 'lobby') return
      const key = `${stage.n}:${stage.seed}`
      if (run.current?.key !== key) {
        const teamIds = d.teams.map((t) => t.id)
        const played = c.playedWith(stage, c.configIn(st))
        const rules = roundRules(d, played)
        const locks = roundLocks(stage, teamIds, played.level ?? d.level, d.doorWord, d.locks)
        const ctx: SimContext = { bots, locks, maxHints: rules.maxHints, limit: rules.limit, penalty: rules.penalty, spots: LOCK_SPOTS, doorWord: d.doorWord }
        run.current = { key, plan: simPlans(stage, teamIds, rules.limit, LOCK_SPOTS), at: 0, ctx }
      }
      if (stage.phase !== 'play') return
      const at = now()
      const sec = c.elapsedPlay(stage, at)
      const events = due(run.current.plan, run.current.at, sec)
      run.current.at = sec
      for (const ev of events) {
        const s = c.stageIn(st)
        if (!s) break
        for (const op of simOps(st, s, ev, at, run.current.ctx)) {
          void r.apply(op)
          st = { ...st, [op.key]: op.value }
        }
      }
    }, TICK_MS)
    return () => clearInterval(t)
  }, [bots, now])

  return { room, me: YOU, speed, setSpeed, now }
}
